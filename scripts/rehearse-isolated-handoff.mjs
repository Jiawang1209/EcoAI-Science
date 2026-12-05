/** Complete fake-installer handoff rehearsal against an owned packaged clone. */
import { _electron, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { createServer, request } from 'node:http'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, realpathSync, existsSync, readdirSync, rmSync, chmodSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { startMockInferenceServer, mockModelsJson, CANNED_REPLY } from './mock-inference-server.mjs'
import { startFakeReleaseFeed } from './fake-release-feed.mjs'
import { ownHandoffApp } from './handoff-owned-processes.mjs'
import { configureRehearsalKey, sendRehearsalMessage, downloadRehearsalUpdate } from './rehearsal-ui.mjs'

const within = (parent, child) => { const part = relative(parent, child); return part === '' || (part !== '..' && !part.startsWith(`..${sep}`) && !isAbsolute(part)) }
const canonicalDestination = input => {
  const missing = []; let current = resolve(input)
  while (!existsSync(current)) { missing.unshift(basename(current)); current = dirname(current) }
  return join(realpathSync(current), ...missing)
}
const sha = bytes => createHash('sha256').update(bytes).digest('hex')

export async function runIsolatedHandoff(executable, output) {
  if (!executable || !isAbsolute(executable) || !output || !isAbsolute(output)) {
    throw new Error('Usage: --isolated <packaged-executable> <external-evidence-directory> (absolute paths)')
  }
  if (process.platform !== 'darwin') throw new Error('Isolated handoff requires a macOS packaged executable')
  const sourceExe = realpathSync(executable), sourceBundle = dirname(dirname(dirname(sourceExe)))
  if (!sourceBundle.endsWith('.app')) throw new Error('Expected an executable inside a .app bundle')
  const evidence = canonicalDestination(output), repo = realpathSync(resolve(import.meta.dirname, '..'))
  if (within(repo, evidence) || within(sourceBundle, evidence)) throw new Error('Evidence must be outside the checkout and input bundle')
  if (existsSync(evidence) && readdirSync(evidence).length) throw new Error('Evidence directory must be empty')
  execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', sourceBundle], { stdio: 'pipe' })
  mkdirSync(evidence, { recursive: true, mode: 0o700 }); chmodSync(evidence, 0o700)
  const samples = [sourceExe, join(sourceBundle, 'Contents/Info.plist'), join(sourceBundle, 'Contents/Resources/app/dist/electron/main.js'), join(sourceBundle, 'Contents/Resources/app/dist/ui/index.html'), join(sourceBundle, 'Contents/_CodeSignature/CodeResources')]
  const sourceHashes = () => Object.fromEntries(samples.map(file => [relative(sourceBundle, file), sha(readFileSync(file))]))
  const before = sourceHashes(), root = mkdtempSync(join(tmpdir(), 'ecoai-handoff-isolated-'))
  const receipt = { passed: false, stage: 'preparing', sourceBefore: before, sourceCheckCoverage: Object.keys(before), launches: 0, normalCloses: 0, checks: [], authorization: [], modelApiKeyOverride: false, privateRootRemoved: false }
  const save = () => writeFileSync(join(evidence, 'acceptance.json'), JSON.stringify(receipt, null, 2).replaceAll(key, '[fixture-key]'), { mode: 0o600 })
  const checked = id => { receipt.checks.push(id); receipt.stage = id; save() }
  let closeApp, app, page, model, feed, guard, primary, failed = false
  const cleanupErrors = []
  const profile = join(root, 'profile'), bundle = join(root, 'EcoAI-Science.app'), workspace = join(root, 'workspace')
  const key = `owned-handoff-${randomUUID()}`
  const redactError = error => error instanceof AggregateError
    ? new AggregateError(error.errors.map(redactError), String(error.message).replaceAll(key, '[fixture-key]'))
    : new Error(String(error?.message ?? error).replaceAll(key, '[fixture-key]'))
  const credentials = join(profile, 'credentials.json'), handoff = join(profile, 'handoff.json')
  const readCredentials = () => JSON.parse(readFileSync(credentials, 'utf8'))
  const metadata = () => page.evaluate(async () => {
    const result = await window.dawn.invoke('listCredentials', {})
    if (!result.ok) throw new Error('Credential metadata IPC failed')
    return result.data
  })
  const close = async () => { const current = closeApp; closeApp = undefined; if (current) { await current(); receipt.normalCloses++; save() } }
  const corrupt = () => {
    const data = readCredentials(); expect(data.encrypted).toBe(true)
    for (const id of Object.keys(data.entries)) data.entries[id] = Buffer.from('v10:owned-unreadable-ciphertext').toString('base64')
    writeFileSync(credentials, JSON.stringify(data, null, 2), { mode: 0o600 })
    return sha(readFileSync(credentials))
  }
  try {
    execFileSync('/bin/cp', ['-cR', sourceBundle, bundle])
    mkdirSync(profile, { mode: 0o700 }); mkdirSync(workspace)
    model = await startMockInferenceServer()
    guard = createServer((req, res) => {
      const allowed = req.headers.authorization === `Bearer ${key}`
      receipt.authorization.push({ stage: receipt.stage, allowed })
      if (!allowed) { res.writeHead(401, { 'content-type': 'application/json' }).end(JSON.stringify({ error: { message: 'Owned handoff credential required' } })); return }
      const upstream = request(new URL(req.url, model.url), { method: req.method, headers: req.headers }, response => {
        res.writeHead(response.statusCode ?? 502, response.headers); response.pipe(res)
      })
      upstream.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end() })
      req.on('aborted', () => upstream.destroy()); res.on('close', () => upstream.destroy()); req.pipe(upstream)
    })
    await new Promise((resolve, reject) => { guard.once('error', reject); guard.listen(0, '127.0.0.1', resolve) })
    const ownedModelUrl = `http://127.0.0.1:${guard.address().port}/v1`
    receipt.stage = 'authorization-proxy-control'
    const unauthorized = await fetch(`${ownedModelUrl}/chat/completions`, { method: 'POST', body: '{}' })
    expect(unauthorized.status).toBe(401); await unauthorized.text()
    receipt.stage = 'configuring-key'
    const modelConfig = mockModelsJson(ownedModelUrl)
    delete modelConfig.providers.deepseek.apiKey
    const models = join(root, 'models.json'); writeFileSync(models, JSON.stringify(modelConfig))
    expect(Object.hasOwn(modelConfig.providers.deepseek, 'apiKey')).toBe(false)
    feed = startFakeReleaseFeed({ version: '9.9.9', packageBytes: 512 * 1024 }); await feed.已就绪
    const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('DAWN_') && !name.startsWith('ECOAI_') && !/API_KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL|ELECTRON_RUN_AS_NODE/i.test(name)))
    const emptyProfile = join(root, 'empty-profile'); writeFileSync(emptyProfile, '')
    const privateTemp = join(root, 'tmp'); mkdirSync(privateTemp)
    Object.assign(env, {
      TMPDIR: privateTemp, TMP: privateTemp, TEMP: privateTemp, ZDOTDIR: root, BASH_ENV: emptyProfile,
      R_PROFILE_USER: emptyProfile, R_ENVIRON_USER: emptyProfile, PYTHONSTARTUP: emptyProfile, IPYTHONDIR: join(root, 'ipython'), JUPYTER_CONFIG_DIR: join(root, 'jupyter'),
      XDG_CONFIG_HOME: join(root, 'xdg-config'), XDG_CACHE_HOME: join(root, 'xdg-cache'), XDG_DATA_HOME: join(root, 'xdg-data'),
      DAWN_DEV_SERVER: '', DAWN_CONFIG: join(profile, 'providers.yaml'), DAWN_DB: join(profile, 'dawn.db'), DAWN_MODELS_JSON: models,
      DAWN_CREDENTIAL_SOURCE: '', DAWN_SKIP_CREDENTIAL_GATE: '', DAWN_HIDE_WINDOW: '1', DAWN_NO_EXTERNAL: '1', DAWN_FAKE_NOTIFY: '1',
      DAWN_UPDATE_FEED: feed.url, DAWN_FAKE_UPDATE_INSTALL: '1', DAWN_DEFAULT_WORKSPACE: workspace,
      DAWN_SKILLS_DIR: join(profile, 'skills'), DAWN_MEMORIES_DIR: join(profile, 'memories'), DAWN_AGENTS_DIR: join(profile, 'agents'),
      DAWN_CLI_HOME: join(profile, 'cli'), DAWN_DOWNLOADS: join(profile, 'downloads'), DAWN_SCRATCH_ROOT: join(profile, 'scratch'),
      ECOAI_ELECTRON_EXIT_DIAGNOSTICS_DIR: join(profile, 'exit-diagnostics'), DAWN_ELECTRON_EXIT_DIAGNOSTICS_DIR: join(profile, 'exit-diagnostics'),
    })
    const launch = async () => {
      app = await _electron.launch({ executablePath: join(bundle, 'Contents/MacOS', basename(sourceExe)), args: [`--user-data-dir=${profile}`, '--use-mock-keychain'], env })
      const child = app.process(), ownedClose = ownHandoffApp(app)
      closeApp = async () => { await ownedClose(); expect(child.exitCode).toBe(0); expect(child.signalCode).toBeNull() }
      receipt.launches++; save()
      page = await app.firstWindow(); await page.locator('.app-shell:visible').waitFor({ timeout: 30_000 })
      const actual = await app.evaluate(({ app }) => ({ packaged: app.isPackaged, userData: app.getPath('userData'), mockKeychain: app.commandLine.hasSwitch('use-mock-keychain') }))
      expect(actual.packaged).toBe(true); expect(actual.mockKeychain).toBe(true); expect(realpathSync(actual.userData)).toBe(realpathSync(profile))
    }
    await launch()
    await page.screenshot({ path: join(evidence, '01-welcome.png') })
    await configureRehearsalKey(page, { key, expectedBaseUrl: ownedModelUrl })
    const available = await page.evaluate(async () => (await window.dawn.invoke('getProviders', {})).data)
    const credentialAgent = available.agents.find(agent => agent.kind === 'native' && agent.provider === 'deepseek')
    expect(credentialAgent).toBeDefined(); receipt.credentialAgentId = credentialAgent.agentId
    expect(readCredentials().encrypted).toBe(true); expect(readFileSync(credentials).includes(Buffer.from(key))).toBe(false)
    checked('ui-encrypted-credential')
    await sendRehearsalMessage(page, 'Owned handoff before update', CANNED_REPLY)
    expect(model.requests.length).toBeGreaterThan(0)
    receipt.beforeUpdateRequests = model.requests.length
    await page.screenshot({ path: join(evidence, '02-before-update.png') })
    await downloadRehearsalUpdate(page)
    await page.getByRole('button', { name: /^(重启并更新|Restart and update)$/ }).click()
    await expect.poll(() => existsSync(handoff) && existsSync(join(profile, 'update/假装换包了.json')), { timeout: 20_000 }).toBe(true)
    expect(readFileSync(handoff).includes(Buffer.from(key))).toBe(false)
    receipt.handoffWrittenByProduction = true
    receipt.fakeInstaller = JSON.parse(readFileSync(join(profile, 'update/假装换包了.json'), 'utf8'))
    checked('production-handoff-and-fake-install')
    await close()
    receipt.corruptedSha256 = corrupt()
    await launch()
    await expect.poll(metadata, { timeout: 30_000 }).toMatchObject({ verified: true, configured: ['deepseek'], broken: [] })
    await expect.poll(() => existsSync(handoff), { timeout: 30_000 }).toBe(false)
    expect(readCredentials().encrypted).toBe(true); expect(sha(readFileSync(credentials))).not.toBe(receipt.corruptedSha256)
    expect(readFileSync(credentials).includes(Buffer.from(key))).toBe(false)
    checked('production-recovery-and-handoff-removal')
    await sendRehearsalMessage(page, 'Owned handoff after recovery', CANNED_REPLY)
    expect(model.requests.length).toBeGreaterThan(receipt.beforeUpdateRequests)
    receipt.afterRecoveryRequests = model.requests.length
    receipt.requestEvidence = {
      beforeMarkerSeen: model.requests.some(record => JSON.stringify(record.body.messages).includes('Owned handoff before update')),
      afterMarkerSeen: model.requests.some(record => JSON.stringify(record.body.messages).includes('Owned handoff after recovery')),
      chatAndAuxRequests: model.requests.length, keyChecks: model.keyChecks.length, titleRequests: model.titleRequests.length,
    }
    expect(receipt.requestEvidence.beforeMarkerSeen && receipt.requestEvidence.afterMarkerSeen).toBe(true)
    await page.screenshot({ path: join(evidence, '03-recovered.png') })
    await close()
    corrupt(); expect(existsSync(handoff)).toBe(false)
    checked('negative-missing-handoff')
    await launch()
    await expect.poll(metadata, { timeout: 30_000 }).toMatchObject({ verified: true, configured: [], broken: ['deepseek'] })
    const beforeNegative = model.requests.length
    // Attempt the real task/runtime gate with no refilled key; an unrelated error is not sufficient.
    const negativeProviders = await page.evaluate(async () => (await window.dawn.invoke('getProviders', {})).data)
    expect(negativeProviders.agents.some(agent => agent.agentId === receipt.credentialAgentId && agent.provider === 'deepseek')).toBe(true)
    const rejected = await page.evaluate(async ({ workspace, agentId }) => window.dawn.invoke('createTask', { agentId, workspace }), { workspace, agentId: receipt.credentialAgentId })
    expect(rejected.ok).toBe(false)
    expect(JSON.stringify(rejected.error)).toMatch(/key|凭证|credential|configured/i)
    receipt.negativeTaskError = rejected.error
    expect(model.requests.length).toBe(beforeNegative)
    receipt.negativeConfigured = (await metadata()).configured
    receipt.negativeModelRequestsAdded = model.requests.length - beforeNegative
    await page.screenshot({ path: join(evidence, '04-no-handoff.png') })
    checked('missing-handoff-cannot-authenticate')
    await close()
    expect(receipt.authorization.some(record => record.stage === 'ui-encrypted-credential' && record.allowed)).toBe(true)
    expect(receipt.authorization.some(record => record.stage === 'production-recovery-and-handoff-removal' && record.allowed)).toBe(true)
    expect(receipt.authorization.filter(record => record.stage === 'authorization-proxy-control')).toEqual([{ stage: 'authorization-proxy-control', allowed: false }])
    expect(receipt.authorization.filter(record => record.stage !== 'authorization-proxy-control').every(record => record.allowed)).toBe(true)
    receipt.passed = true
  } catch (error) { failed = true; primary = error }
  finally {
    try { await close() } catch (error) { cleanupErrors.push(error) }
    for (const resource of [feed, model]) if (resource) { try { await resource.close() } catch (error) { cleanupErrors.push(error) } }
    if (guard) { try { await new Promise((resolve, reject) => { guard.close(error => error ? reject(error) : resolve()); guard.closeAllConnections() }) } catch (error) { cleanupErrors.push(error) } }
    try { receipt.sourceAfter = sourceHashes(); expect(receipt.sourceAfter).toEqual(before); receipt.sourceUnchanged = true } catch (error) { cleanupErrors.push(error) }
    try { rmSync(root, { recursive: true, force: true }) } catch (error) { cleanupErrors.push(error) }
    receipt.privateRootRemoved = !existsSync(root)
    receipt.passed = receipt.passed && !failed && cleanupErrors.length === 0 && receipt.privateRootRemoved
    receipt.scope = 'Actual packaged current UI, encrypted credential store and production handoff with shared local deterministic model and fake installer; mock keychain; no physical package swap or paid-provider claim'
    if (failed || cleanupErrors.length) receipt.failure = String(primary ?? cleanupErrors[0]).replaceAll(key, '[fixture-key]')
    try { save() } catch (error) { cleanupErrors.push(error) }
  }
  if (cleanupErrors.length) throw new AggregateError((failed ? [primary, ...cleanupErrors] : cleanupErrors).map(redactError), 'Isolated handoff cleanup failed')
  if (failed) throw redactError(primary)
  console.log(`Isolated handoff passed; evidence: ${evidence}`)
}
