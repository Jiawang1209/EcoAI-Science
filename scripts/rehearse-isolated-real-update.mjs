import { expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, readdirSync, realpathSync, statSync, rmSync, watch, chmodSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { tmpdir } from 'node:os'
import { 比版本 } from '../src/update/版本.ts'
import { startFakeReleaseFeed } from './fake-release-feed.mjs'
import { mockModelsJson, CANNED_REPLY } from './mock-inference-server.mjs'
import { startRehearsalModel, rehearsalEnvironment, serializeRehearsalError } from './rehearsal-fixture.mjs'
import { createNativeRehearsal } from './rehearsal-native-app.mjs'
import { configureRehearsalKey, sendRehearsalMessage, downloadRehearsalUpdate } from './rehearsal-ui.mjs'

const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex')
const within = (parent, child) => { const part = relative(parent, child); return !part || (part !== '..' && !part.startsWith(`..${sep}`) && !isAbsolute(part)) }
const destination = input => {
  const missing = []; let parent = resolve(input)
  while (!existsSync(parent)) { missing.unshift(basename(parent)); parent = dirname(parent) }
  return join(realpathSync(parent), ...missing)
}
const signature = app => execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', app], { stdio: 'pipe' })
const fingerprint = app => Object.fromEntries(['Contents/Info.plist', 'Contents/Resources/app/package.json', 'Contents/Resources/app/dist/electron/main.js', 'Contents/Resources/app/dist/ui/index.html', 'Contents/_CodeSignature/CodeResources'].map(path => [path, sha(join(app, path))]))
const binding = profile => JSON.parse(readFileSync(join(profile, 'onboarding-installation.json'), 'utf8'))
const unzip = (zip, folder) => {
  mkdirSync(folder); execFileSync('/usr/bin/ditto', ['-x', '-k', zip, folder])
  const apps = readdirSync(folder, { withFileTypes: true }).filter(entry => entry.isDirectory() && entry.name.endsWith('.app'))
  if (apps.length !== 1) throw new Error('Expected exactly one actual .app in the input ZIP')
  const app = realpathSync(join(folder, apps[0].name)); if (!within(realpathSync(folder), app)) throw new Error('Input app escaped its owned extraction directory')
  signature(app)
  const version = JSON.parse(readFileSync(join(app, 'Contents/Resources/app/package.json'), 'utf8')).version
  const executableName = execFileSync('/usr/libexec/PlistBuddy', ['-c', 'Print :CFBundleExecutable', join(app, 'Contents/Info.plist')], { encoding: 'utf8' }).trim()
  if (!executableName || basename(executableName) !== executableName) throw new Error('Invalid package executable name')
  return { app, version, executableName, fingerprint: fingerprint(app) }
}

export async function runPhysicalUpdate({ previousZip, nextZip, evidence, isolated = true, key: liveKey, mismatchPackage = false }) {
  if (![previousZip, nextZip, evidence].every(value => typeof value === 'string' && isAbsolute(value))) throw new Error('Use absolute ZIP and external evidence paths')
  if (process.platform !== 'darwin') throw new Error('Physical update rehearsal requires macOS')
  const output = destination(evidence), repo = realpathSync(resolve(import.meta.dirname, '..'))
  if (within(repo, output) || (existsSync(output) && readdirSync(output).length)) throw new Error('Evidence must be an empty external directory')
  if (!isolated && (!liveKey || mismatchPackage)) throw new Error('Live mode requires a real key and a normal update')
  const inputs = { previous: { path: realpathSync(previousZip), sha256: sha(previousZip) }, next: { path: realpathSync(nextZip), sha256: sha(nextZip) } }
  mkdirSync(output, { recursive: true, mode: 0o700 }); chmodSync(output, 0o700)
  const root = mkdtempSync(join(tmpdir(), 'ecoai-physical-update-')), profile = join(root, 'profile'), workspace = join(root, 'workspace')
  const receipt = { passed: false, case: mismatchPackage ? 'mismatch-package' : 'normal', isolated, stage: 'preparing', inputs, authorization: [], checks: [], manualLaunches: 0, automaticRelaunches: 0 }
  const key = isolated ? `owned-physical-${randomUUID()}` : liveKey
  const save = () => writeFileSync(join(output, 'acceptance.json'), JSON.stringify(receipt, null, 2).replaceAll(key, '[rehearsal-key]'), { mode: 0o600 })
  const checked = stage => { receipt.stage = stage; receipt.checks.push(stage); save() }
  const safeError = error => error instanceof AggregateError ? new AggregateError(error.errors.map(safeError), String(error.message).replaceAll(key, '[rehearsal-key]')) : new Error(String(error?.message ?? error).replaceAll(key, '[rehearsal-key]'))
  let fixture, feed, native, watcher, primary, failed = false, page
  const cleanupErrors = []
  const invoke = (operation, request = {}) => page.evaluate(async ({ operation, request }) => {
    const response = await window.dawn.invoke(operation, request)
    if (!response.ok) throw new Error(JSON.stringify(response.error))
    return response.data
  }, { operation, request })
  try {
    const previous = unzip(inputs.previous.path, join(root, 'previous-source')), next = unzip(inputs.next.path, join(root, 'next-source'))
    if (比版本(next.version, previous.version) !== 1) throw new Error('The next package must have a strictly newer actual version')
    receipt.versions = { previous: previous.version, next: next.version }
    const applications = join(root, 'Applications'); mkdirSync(applications); mkdirSync(profile, { mode: 0o700 }); mkdirSync(workspace)
    const app = join(applications, basename(previous.app)); execFileSync('/bin/cp', ['-cR', previous.app, app])
    const initialInode = statSync(app).ino, initialFiles = fingerprint(app), credentials = join(profile, 'credentials.json'), handoff = join(profile, 'handoff.json')
    fixture = isolated ? await startRehearsalModel(receipt, key) : undefined
    const models = join(root, 'models.json'), modelConfig = fixture ? mockModelsJson(fixture.url) : {}
    if (fixture) { delete modelConfig.providers.deepseek.apiKey; expect(Object.hasOwn(modelConfig.providers.deepseek, 'apiKey')).toBe(false) }
    writeFileSync(models, JSON.stringify(modelConfig))
    if (fixture) { const denied = await fetch(`${fixture.url}/chat/completions`, { method: 'POST', body: '{}' }); expect(denied.status).toBe(401); await denied.text() }
    const served = mismatchPackage ? inputs.previous : inputs.next
    feed = startFakeReleaseFeed({ version: next.version, packageFile: served.path }); await feed.已就绪
    const env = rehearsalEnvironment({ root, profile, models, workspace, feedUrl: feed.url })
    expect(env.DAWN_FAKE_UPDATE_INSTALL).toBe('')
    native = await createNativeRehearsal({ executablePath: join(app, 'Contents/MacOS', previous.executableName), profile, env, receipt, mockKeychain: isolated })
    const launched = await native.launch(previous.version); page = launched.page; receipt.manualLaunches++
    await page.screenshot({ path: join(output, '01-previous-welcome.png') })
    await configureRehearsalKey(page, { key, ...(fixture ? { expectedBaseUrl: fixture.url } : {}) })
    const expectedReply = isolated ? CANNED_REPLY : 'OK'
    const beforeAnswer = await sendRehearsalMessage(page, 'Reply with exactly one word: OK. Owned physical before update', expectedReply)
    if (!isolated) expect(beforeAnswer).toBe('OK')
    expect(JSON.parse(readFileSync(credentials, 'utf8')).encrypted).toBe(true); expect(readFileSync(credentials).includes(Buffer.from(key))).toBe(false)
    const initialBinding = binding(profile), configFile = join(profile, 'providers.yaml'), configSha = sha(configFile), taskIds = (await invoke('listTasks')).map(task => task.taskId)
    expect(taskIds.length).toBeGreaterThan(0)
    receipt.before = { identity: launched.identity, inode: initialInode, files: initialFiles, binding: initialBinding, configSha, taskIds, credentialsSha: sha(credentials) }
    checked('previous-ui-and-credential')
    await downloadRehearsalUpdate(page, { readyTimeoutMs: 180_000 })
    const ready = await invoke('getUpdateState'); expect(ready.状态.阶段).toBe('ready')
    receipt.download = { bytes: statSync(ready.状态.包路径).size, sha256: sha(ready.状态.包路径) }; expect(receipt.download.sha256).toBe(served.sha256)
    const captureHandoff = () => {
      if (!existsSync(handoff)) return
      const bytes = readFileSync(handoff), envelope = JSON.parse(bytes.toString('utf8'))
      if (envelope.v !== 1 || envelope.从 !== previous.version || envelope.到 !== next.version) return
      receipt.handoff = { version: envelope.v, from: envelope.从, to: envelope.到, sha256: createHash('sha256').update(bytes).digest('hex'), mode: statSync(handoff).mode & 0o777, plaintextAbsent: !bytes.includes(Buffer.from(key)) }
    }
    watcher = watch(profile, (_event, name) => { if (String(name) === 'handoff.json') { try { captureHandoff() } catch {} } })
    await page.screenshot({ path: join(output, '02-actual-zip-ready.png') })
    checked('real-zip-downloaded')
    native.beforeInstall()
    await page.getByRole('button', { name: /^(重启并更新|Restart and update)$/ }).click().catch(error => { if (!page.isClosed()) throw error })
    await expect.poll(() => { try { captureHandoff() } catch {}; return Boolean(receipt.handoff) }, { timeout: 30_000 }).toBe(true)
    expect(receipt.handoff.mode).toBe(0o600); expect(receipt.handoff.plaintextAbsent).toBe(true)
    if (mismatchPackage) {
      await expect.poll(async () => (await invoke('getUpdateState')).状态.阶段, { timeout: 120_000 }).toBe('failed')
      const rejected = (await invoke('getUpdateState')).状态
      expect(rejected.失败于).toBe('安装'); expect(rejected.原话).toMatch(/版本.*对不上/)
      await expect(page.locator('.update-why:visible')).toContainText('对不上')
      expect(statSync(app).ino).toBe(initialInode); expect(fingerprint(app)).toEqual(initialFiles); expect(existsSync(`${app}.old-${previous.version}`)).toBe(false)
      const stillRunning = await native.metadata(); expect(stillRunning.pid).toBe(launched.identity.pid); expect(stillRunning.version).toBe(previous.version)
      receipt.rejection = { state: rejected, originalPidRetained: true, originalFilesRetained: true, handoffRemains: existsSync(handoff) }
      await page.screenshot({ path: join(output, '03-version-rejected.png') }); checked('mismatched-version-rejected-before-backup')
    } else {
      const restarted = await native.relaunched(next.version); page = restarted.page; receipt.automaticRelaunches++
      expect(restarted.identity.pid).not.toBe(launched.identity.pid)
      const backup = `${app}.old-${previous.version}`
      expect(statSync(backup).ino).toBe(initialInode); expect(statSync(app).ino).not.toBe(initialInode)
      expect(fingerprint(backup)).toEqual(initialFiles); expect(fingerprint(app)).toEqual(next.fingerprint); signature(app); signature(backup)
      expect(existsSync(join(profile, 'update/假装换包了.json'))).toBe(false)
      await expect.poll(() => invoke('listCredentials'), { timeout: 30_000 }).toMatchObject({ encrypted: true, verified: true, configured: ['deepseek'], broken: [] })
      await expect.poll(() => existsSync(handoff), { timeout: 30_000 }).toBe(false)
      const updatedBinding = binding(profile); expect(updatedBinding.installationId).not.toBe(initialBinding.installationId); expect(updatedBinding.onboardingId).toBe(initialBinding.onboardingId)
      expect(await page.evaluate(() => window.dawn.installationId)).toBe(initialBinding.onboardingId); await expect(page.locator('.setup-wizard')).toHaveCount(0)
      expect(sha(configFile)).toBe(configSha); const retained = (await invoke('listTasks')).map(task => task.taskId); expect(retained).toEqual(expect.arrayContaining(taskIds))
      await expect(page.getByText(`v${next.version}`, { exact: true }).filter({ visible: true })).toBeVisible()
      checked('physical-swap-and-automatic-relaunch')
      const afterAnswer = await sendRehearsalMessage(page, 'Reply with exactly one word: OK. Owned physical after update', expectedReply)
      if (!isolated) expect(afterAnswer).toBe('OK')
      expect(readFileSync(credentials).includes(Buffer.from(key))).toBe(false)
      receipt.after = { identity: restarted.identity, inode: statSync(app).ino, backupInode: statSync(backup).ino, files: fingerprint(app), binding: updatedBinding, configSha: sha(configFile), credentialsSha: sha(credentials), retainedTaskIds: retained }
      await page.screenshot({ path: join(output, '03-automatically-restarted.png') }); checked('new-version-authorized-answer')
    }
    await native.close(); receipt.passed = true
  } catch (error) { failed = true; primary = error }
  finally {
    watcher?.close()
    if (native) { try { await native.cleanup() } catch (error) { cleanupErrors.push(error) } }
    for (const resource of [feed, fixture]) if (resource) { try { await resource.close() } catch (error) { cleanupErrors.push(error) } }
    if (fixture) receipt.finalModelEvidence = fixture.snapshot()
    try { expect(sha(inputs.previous.path)).toBe(inputs.previous.sha256); expect(sha(inputs.next.path)).toBe(inputs.next.sha256); receipt.inputsUnchanged = true } catch (error) { cleanupErrors.push(error) }
    try { rmSync(root, { recursive: true, force: true }) } catch (error) { cleanupErrors.push(error) }
    receipt.privateRootRemoved = !existsSync(root); receipt.passed = receipt.passed && !failed && !cleanupErrors.length && receipt.privateRootRemoved
    receipt.scope = isolated ? 'Two real ZIPs, production download/swap/backup/automatic relaunch with local shared model and mock keychain; no paid-provider/system-keychain/cross-platform acceptance' : 'Two real ZIPs and live provider/system keychain'
    if (failed || cleanupErrors.length) {
      receipt.failure = String(primary ?? cleanupErrors[0]).replaceAll(key, '[rehearsal-key]')
      if (failed) receipt.primaryError = serializeRehearsalError(primary, key)
      receipt.cleanupErrors = cleanupErrors.map(error => serializeRehearsalError(error, key))
    }
    try { save() } catch (error) { cleanupErrors.push(error) }
  }
  if (cleanupErrors.length) throw new AggregateError((failed ? [primary, ...cleanupErrors] : cleanupErrors).map(safeError), 'Physical update rehearsal cleanup failed')
  if (failed) throw safeError(primary)
  console.log(`Physical update ${mismatchPackage ? 'rejection control' : 'automatic relaunch'} passed; evidence: ${output}`)
}
