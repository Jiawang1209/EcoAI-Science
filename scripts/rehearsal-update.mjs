/** Full current UI recovery from owned unreadable previous-version ciphertext, without handoff. */
import { expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, realpathSync, existsSync, readdirSync, rmSync, chmodSync, statSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { mockModelsJson, CANNED_REPLY } from './mock-inference-server.mjs'
import { startFakeReleaseFeed } from './fake-release-feed.mjs'
import { startRehearsalModel, rehearsalEnvironment, serializeRehearsalError } from './rehearsal-fixture.mjs'
import { createNativeRehearsal } from './rehearsal-native-app.mjs'
import { configureRehearsalKey, sendRehearsalMessage } from './rehearsal-ui.mjs'
import { verifyUpdateStartup } from './rehearsal-update-proof.mjs'

const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const within = (parent, child) => { const part = relative(parent, child); return part === '' || (part !== '..' && !part.startsWith(`..${sep}`) && !isAbsolute(part)) }
const canonicalDestination = input => {
  const missing = []; let current = resolve(input)
  while (!existsSync(current)) { missing.unshift(basename(current)); current = dirname(current) }
  return join(realpathSync(current), ...missing)
}
const invoke = (page, op, input = {}) => page.evaluate(async ({ op, input }) => {
  const result = await window.dawn.invoke(op, input)
  if (!result.ok) throw new Error(`${op}: ${JSON.stringify(result.error)}`)
  return result.data
}, { op, input })

export async function runUpdateRehearsal({ executable, output, isolated = true, liveKey }) {
  if (!executable || !isAbsolute(executable) || !output || !isAbsolute(output)) throw new Error('Usage: --isolated <packaged-executable> <external-evidence-directory> (absolute paths)')
  if (process.platform !== 'darwin') throw new Error('Update re-entry rehearsal requires a macOS packaged executable')
  if (!isolated && !liveKey) throw new Error('Live update rehearsal requires a real provider credential')
  const sourceExe = realpathSync(executable), sourceBundle = dirname(dirname(dirname(sourceExe)))
  if (!sourceBundle.endsWith('.app')) throw new Error('Expected an executable inside a .app bundle')
  const evidence = canonicalDestination(output), repo = realpathSync(resolve(import.meta.dirname, '..'))
  if (within(repo, evidence) || within(sourceBundle, evidence)) throw new Error('Evidence must be outside the checkout and input bundle')
  if (existsSync(evidence) && readdirSync(evidence).length) throw new Error('Evidence directory must be empty')
  execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', sourceBundle], { stdio: 'pipe' })
  mkdirSync(evidence, { recursive: true, mode: 0o700 }); chmodSync(evidence, 0o700)
  const samples = [sourceExe, join(sourceBundle, 'Contents/Info.plist'), join(sourceBundle, 'Contents/Resources/app/dist/electron/main.js'), join(sourceBundle, 'Contents/Resources/app/dist/ui/index.html'), join(sourceBundle, 'Contents/_CodeSignature/CodeResources')]
  const sourceHashes = () => Object.fromEntries(samples.map(file => [relative(sourceBundle, file), sha(readFileSync(file))]))
  const before = sourceHashes(), root = mkdtempSync(join(realpathSync('/tmp'), 'ecoai-update-'))
  const key = isolated ? `owned-update-${randomUUID()}` : liveKey
  const receipt = { passed: false, stage: 'preparing', isolated, sourceBefore: before, sourceCheckCoverage: Object.keys(before), checks: [], authorization: [], modelApiKeyOverride: false, privateRootRemoved: false, homeUnchanged: true, pageErrors: [] }
  const save = () => writeFileSync(join(evidence, 'acceptance.json'), JSON.stringify(receipt, null, 2).replaceAll(key, '[rehearsal-key]'), { mode: 0o600 })
  const checked = id => { receipt.stage = id; receipt.checks.push(id); save() }
  const profile = join(root, 'profile'), bundle = join(root, 'EcoAI-Science.app'), workspace = join(root, 'workspace')
  const credentials = join(profile, 'credentials.json'), handoff = join(profile, 'handoff.json'), sentinel = join(workspace, 'preserve.txt')
  const seed = { encrypted: true, entries: { deepseek: Buffer.from('v10:not-this-key').toString('base64'), 'ssh:old': Buffer.from('v10:pw').toString('base64') } }
  const readCredentials = () => JSON.parse(readFileSync(credentials, 'utf8'))
  let native, page, fixture, feed, primary, failed = false
  const cleanupErrors = []
  const shot = name => page.screenshot({ path: join(evidence, name) })
  const assertStored = () => {
    const data = readCredentials()
    expect(data.encrypted).toBe(true); expect(readFileSync(credentials, 'utf8')).not.toContain(key)
    expect(data.entries.deepseek).not.toBe(seed.entries.deepseek); expect(data.entries['ssh:old']).toBe(seed.entries['ssh:old'])
    expect(statSync(credentials).mode & 0o777).toBe(0o600)
    expect(readFileSync(sentinel, 'utf8')).toBe('owned update workspace sentinel\n')
    expect(existsSync(handoff)).toBe(false)
  }
  try {
    execFileSync('/bin/cp', ['-cR', sourceBundle, bundle])
    mkdirSync(profile, { mode: 0o700 }); mkdirSync(workspace)
    writeFileSync(credentials, JSON.stringify(seed, null, 2), { mode: 0o600 }); writeFileSync(sentinel, 'owned update workspace sentinel\n')
    receipt.seedCipherSha256 = sha(readFileSync(credentials))
    let models = '', baseUrl
    if (isolated) {
      fixture = await startRehearsalModel(receipt, key); baseUrl = fixture.url
      receipt.stage = 'authorization-proxy-control'
      const rejected = await fetch(`${baseUrl}/chat/completions`, { method: 'POST', body: '{}' })
      expect(rejected.status).toBe(401); await rejected.text()
      const config = mockModelsJson(baseUrl); delete config.providers.deepseek.apiKey
      expect(Object.hasOwn(config.providers.deepseek, 'apiKey')).toBe(false)
      models = join(root, 'models.json'); writeFileSync(models, JSON.stringify(config))
    }
    const version = JSON.parse(readFileSync(join(bundle, 'Contents/Resources/app/package.json'), 'utf8')).version
    feed = startFakeReleaseFeed({ version, packageBytes: 4096 }); await feed.已就绪
    const env = rehearsalEnvironment({ root, profile, models, workspace, feedUrl: feed.url })
    Object.assign(env, { HISTFILE: join(root, 'shell-history'), PYTHONHISTFILE: join(root, 'python-history'), R_HISTFILE: join(root, 'r-history') })
    expect(env.HOME).toBe(process.env.HOME)
    native = await createNativeRehearsal({ executablePath: join(bundle, 'Contents/MacOS', basename(sourceExe)), profile, env, receipt, mockKeychain: isolated, shellTimeoutMs: 3_000 })
    const launch = async () => {
      ;({ page } = await native.launch(version)); page.setDefaultTimeout(30_000)
      page.on('pageerror', error => receipt.pageErrors.push(error.message))
    }
    await launch(); await shot('01-window.png')
    await expect.poll(() => invoke(page, 'listCredentials'), { timeout: 20_000 }).toMatchObject({ verified: true, configured: [], broken: ['deepseek'] })
    receipt.brokenMetadata = await invoke(page, 'listCredentials')
    expect(existsSync(handoff)).toBe(false); expect(sha(readFileSync(credentials))).toBe(receipt.seedCipherSha256)
    const log = readFileSync(join(profile, 'startup.log'), 'utf8')
    writeFileSync(join(evidence, 'startup-before-refill.log'), log.replaceAll(key, '[rehearsal-key]'), { mode: 0o600 })
    receipt.startup = verifyUpdateStartup(log)
    checked('deferred-warmup-and-unreadable-cipher')
    const agent = (await invoke(page, 'getProviders')).agents.find(item => item.kind === 'native' && item.provider === 'deepseek')
    expect(agent).toBeDefined(); receipt.credentialAgentId = agent.agentId
    const rejected = await page.evaluate(async input => window.dawn.invoke('createTask', input), { agentId: agent.agentId, workspace })
    expect(rejected.ok).toBe(false); expect(JSON.stringify(rejected.error)).toMatch(/key|凭证|credential|configured/i)
    receipt.unconfiguredTaskError = rejected.error
    expect(await invoke(page, 'listTasks')).toEqual([])
    if (fixture) { expect(fixture.snapshot().authorized).toBe(0); receipt.beforeRefillRequests = fixture.snapshot() }
    checked('unreadable-credential-cannot-start-task')
    // Existing credential records mark an upgrade, so current onboarding opens from Navigation.
    await page.getByRole('button', { name: /^(导航栏|Navigation)$/ }).click()
    await configureRehearsalKey(page, {
      key, expectedBaseUrl: baseUrl,
      beforeSave: async ({ wizard }) => {
        await wizard.getByText(/解不开|decrypted/i).waitFor({ state: 'visible' })
        expect(sha(readFileSync(credentials))).toBe(receipt.seedCipherSha256)
        await shot('02-unreadable-key-page.png')
      },
      afterSave: async ({ wizard }) => {
        await wizard.getByText(/解不开|decrypted/i).waitFor({ state: 'detached' })
        receipt.refilledMetadata = await invoke(page, 'listCredentials')
        expect(receipt.refilledMetadata).toMatchObject({ verified: true, encrypted: true, configured: ['deepseek'], broken: [] })
        assertStored(); await shot('03-saved-on-key-page.png')
      },
    })
    checked('current-ui-refill-encrypted-and-warning-cleared')
    const first = isolated ? 'Owned update after re-entry' : 'Reply with exactly one word: OK'
    const second = isolated ? 'Owned update after restart' : 'Reply with exactly one word: OK'
    receipt.firstReply = await sendRehearsalMessage(page, first, isolated ? CANNED_REPLY : 'OK')
    if (!isolated) expect(receipt.firstReply).toBe('OK')
    await expect.poll(async () => (await invoke(page, 'listTasks'))[0]?.title, { timeout: 20_000 }).toBeTruthy()
    const tasks = await invoke(page, 'listTasks'); expect(tasks).toHaveLength(1); receipt.firstTask = tasks[0]
    assertStored(); receipt.refilledCipherSha256 = sha(readFileSync(credentials))
    checked('completed-authorized-reply'); await shot('04-replied.png'); await native.close()
    await launch()
    await expect.poll(() => invoke(page, 'listCredentials'), { timeout: 20_000 }).toMatchObject({ verified: true, encrypted: true, configured: ['deepseek'], broken: [] })
    expect(sha(readFileSync(credentials))).toBe(receipt.refilledCipherSha256); assertStored()
    await expect(page.locator('.setup-wizard')).toHaveCount(0)
    const restored = await invoke(page, 'listTasks'); expect(restored).toHaveLength(1); expect(restored[0].taskId).toBe(receipt.firstTask.taskId)
    const title = receipt.firstTask.title
    if (await page.locator('.app-home').isVisible()) await page.locator('.app-home-session').filter({ has: page.getByText(title, { exact: true }) }).click()
    else await page.locator('.sidebar').getByText(title, { exact: true }).click()
    receipt.secondReply = await sendRehearsalMessage(page, second, isolated ? CANNED_REPLY : 'OK')
    if (!isolated) expect(receipt.secondReply).toBe('OK')
    const resumed = await invoke(page, 'listTasks'); expect(resumed).toHaveLength(1); expect(resumed[0].taskId).toBe(receipt.firstTask.taskId)
    const snapshot = await invoke(page, 'subscribeSession', { sessionId: resumed[0].sessionId })
    const userTurns = snapshot.items.filter(item => item.type === 'turn' && item.who === 'user').map(item => item.text)
    expect(userTurns).toEqual([first, second]); receipt.restoredTask = resumed[0]; receipt.userTurns = userTurns
    expect(sha(readFileSync(credentials))).toBe(receipt.refilledCipherSha256); assertStored()
    receipt.unrelatedSshCipherPreserved = true; receipt.workspaceSentinelPreserved = true
    checked('restart-reuses-key-and-same-task'); await shot('05-restored-replied.png')
    writeFileSync(join(evidence, 'startup-complete.log'), readFileSync(join(profile, 'startup.log'), 'utf8').replaceAll(key, '[rehearsal-key]'), { mode: 0o600 })
    await native.close(); expect(receipt.pageErrors).toEqual([])
    if (isolated) {
      expect(receipt.authorization.filter(item => !item.allowed)).toEqual([{ stage: 'authorization-proxy-control', allowed: false }])
      expect(receipt.authorization.some(item => item.stage === 'current-ui-refill-encrypted-and-warning-cleared' && item.allowed)).toBe(true)
      expect(receipt.authorization.some(item => item.stage === 'completed-authorized-reply' && item.allowed)).toBe(true)
    }
    receipt.passed = true
  } catch (error) {
    failed = true; primary = error
    try { if (page) await shot('failure.png') } catch {}
  } finally {
    for (const resource of [native && { close: () => native.cleanup() }, feed, fixture]) if (resource) { try { await resource.close() } catch (error) { cleanupErrors.push(error) } }
    if (fixture) receipt.finalRequestEvidence = fixture.snapshot()
    try { receipt.sourceAfter = sourceHashes(); expect(receipt.sourceAfter).toEqual(before); execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', sourceBundle], { stdio: 'pipe' }); receipt.sourceUnchanged = true } catch (error) { cleanupErrors.push(error) }
    try { rmSync(root, { recursive: true, force: true }) } catch (error) { cleanupErrors.push(error) }
    receipt.privateRootRemoved = !existsSync(root)
    receipt.passed = receipt.passed && !failed && cleanupErrors.length === 0 && receipt.privateRootRemoved
    receipt.scope = isolated ? 'Actual packaged current UI, production deferred warmup/decryption and credential/task gates, mock keychain and local authorized model, encrypted re-entry and same-task restart; no paid API, system ACL, physical binary swap or cold OS claim. Shell budget starts at CDP page discovery.' : 'Real provider/system keychain with owned bad-cipher fixture and private app data; no physical identity-change or cold-OS claim'
    if (failed) receipt.primaryError = serializeRehearsalError(primary, key)
    receipt.cleanupErrors = cleanupErrors.map(error => serializeRehearsalError(error, key))
    try { save() } catch (error) { cleanupErrors.push(error) }
  }
  const redact = error => {
    const data = serializeRehearsalError(error, key)
    const result = error instanceof AggregateError ? new AggregateError(error.errors.map(redact), data.message) : new Error(data.message)
    result.name = data.name; if (data.stack) result.stack = data.stack
    return result
  }
  if (cleanupErrors.length) throw new AggregateError((failed ? [primary, ...cleanupErrors] : cleanupErrors).map(redact), 'Update rehearsal cleanup failed')
  if (failed) throw redact(primary)
  console.log(`Update re-entry rehearsal passed; evidence: ${evidence}`)
}
