/** Real macOS packaged acceptance; only a private clone/profile may be changed. */
import { _electron, expect } from '@playwright/test'
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, renameSync, realpathSync, rmSync, existsSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { startMockInferenceServer, mockModelsJson } from './mock-inference-server.mjs'
import { startFakeReleaseFeed } from './fake-release-feed.mjs'
import { getInstallationId } from '../src/electron/installation-id.ts'
import { preserveUpdatedOnboarding } from '../src/electron/onboarding-installation-state.ts'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { killOwnedProcessTree } from '../src/runtime/process-tree.ts'

if (process.platform !== 'darwin' || !process.argv[2] || !isAbsolute(process.argv[3] ?? '')) {
  throw new Error('Pass a macOS packaged executable and an absolute external evidence directory')
}
const canonicalDestination = input => {
  const missing = []; let current = resolve(input)
  while (!existsSync(current)) { missing.unshift(basename(current)); current = dirname(current) }
  return join(realpathSync(current), ...missing)
}
const sourceExe = realpathSync(resolve(process.argv[2])), evidence = canonicalDestination(process.argv[3])
const sourceBundle = dirname(dirname(dirname(sourceExe)))
if (!sourceBundle.endsWith('.app')) throw new Error('Expected an executable inside a .app bundle')
const within = (parent, child) => { const part = relative(parent, child); return part === '' || (part !== '..' && !part.startsWith(`..${sep}`) && !isAbsolute(part)) }
if (within(sourceBundle, evidence) || within(realpathSync(resolve(import.meta.dirname, '..')), evidence)) throw new Error('Evidence must be outside the source bundle and checkout')
if (existsSync(evidence) && readdirSync(evidence).length) throw new Error('Evidence directory must be empty; choose a fresh run directory')
mkdirSync(evidence, { recursive: true, mode: 0o700 })
const receipt = { runId: randomUUID(), stage: 'preflight', passed: false, platform: process.platform, arch: process.arch, sourceUnchanged: false, privateRootRemoved: false, launches: 0, normalCloses: 0, packagedPageLoads: 0, sourceCheckCoverage: [], scenarioChecks: [], retentionSnapshots: [], runtimeVersions: [], unconfiguredSnapshots: [] }
const save = () => writeFileSync(join(evidence, 'acceptance.json'), JSON.stringify(receipt, null, 2), { mode: 0o600 })
const checked = id => { receipt.scenarioChecks.push({ id, passed: true }); save() }
writeFileSync(join(evidence, 'acceptance.json'), JSON.stringify(receipt, null, 2), { mode: 0o600 })
const sourceResources = join(sourceBundle, 'Contents', 'Resources')
const sourceEntry = join(sourceResources, 'app', 'dist', 'electron', 'main.js')
const sourceIdentity = () => getInstallationId({ platform: 'darwin', executablePath: sourceExe, entryPath: sourceEntry, resourcesPath: sourceResources })
const sourceBytes = () => Object.fromEntries([sourceExe, sourceEntry, join(sourceBundle, 'Contents', 'Info.plist'), join(sourceResources, 'app', 'dist', 'ui', 'index.html'), join(sourceBundle, 'Contents', '_CodeSignature', 'CodeResources')]
  .map(file => [relative(sourceBundle, file), createHash('sha256').update(readFileSync(file)).digest('hex')]))
const signatureValid = target => {
  try { execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', target], { stdio: 'pipe' }); return true } catch { return false }
}
const sourceSignatureValid = () => signatureValid(sourceBundle)
if (!sourceSignatureValid()) throw new Error('Input package signature verification failed before acceptance')
const initialIdentity = sourceIdentity(), initialBytes = sourceBytes()
receipt.sourceCheckCoverage = Object.keys(initialBytes)
const dir = mkdtempSync(join(tmpdir(), 'ecoai-packaged-install-onboarding-'))
const bundle = join(dir, 'EcoAI-Science.app'), executablePath = join(bundle, 'Contents', 'MacOS', basename(sourceExe))
let app, page, server, releases, profile, config, database, scenariosPassed = false
let retainedConfig, retainedTaskId, retainedCredentialBytes

const modelFile = join(dir, 'models.json'), workspace = join(dir, 'workspace')
const selectProfile = name => {
  profile = join(dir, name); mkdirSync(profile, { recursive: true, mode: 0o700 })
  config = join(profile, 'providers.yaml'); database = join(profile, 'dawn.db')
  writeFileSync(config, 'agents:\n  ds-chat:\n    kind: native\n    provider: deepseek\n    model: deepseek-flash\n    capabilities: [chat, exec]\n')
}
const installation = () => page.evaluate(() => window.dawn.installationId)
const wizard = () => page.locator('.setup-wizard')
const home = () => page.getByRole('heading', { name: 'EcoAI-Science', exact: true })
const snapshot = name => page.screenshot({ path: join(evidence, name), animations: 'disabled' })
const cloneIdentity = () => getInstallationId({ platform: 'darwin', executablePath, entryPath: join(bundle, 'Contents', 'Resources', 'app', 'dist', 'electron', 'main.js'), resourcesPath: join(bundle, 'Contents', 'Resources') })
const retained = async phase => {
  await expect.poll(() => page.evaluate(async () => (await window.dawn.invoke('listCredentials', {})).data), { timeout: 20_000 })
    .toMatchObject({ configured: ['deepseek'], verified: true, encrypted: true })
  const value = await page.evaluate(async () => {
    const credentials = await window.dawn.invoke('listCredentials', {})
    const tasks = await window.dawn.invoke('listTasks', {})
    if (!credentials.ok || !tasks.ok) throw new Error('Retention IPC failed')
    return { credentials: credentials.data, tasks: tasks.data, sentinel: localStorage.getItem('onboarding-test-preserved') }
  })
  expect(value.credentials).toMatchObject({ configured: ['deepseek'], verified: true, encrypted: true })
  expect(value.tasks.some(task => task.taskId === retainedTaskId)).toBe(true)
  expect(value.sentinel).toBe('existing-user-data')
  const currentConfig = readFileSync(config)
  expect(currentConfig.equals(retainedConfig)).toBe(true)
  const currentCredentials = readFileSync(join(profile, 'credentials.json'))
  expect(currentCredentials.equals(retainedCredentialBytes)).toBe(true)
  receipt.retentionSnapshots.push({ phase, taskId: retainedTaskId, configured: value.credentials.configured, encrypted: value.credentials.encrypted, sentinel: value.sentinel, configSha256: createHash('sha256').update(currentConfig).digest('hex'), credentialSha256: createHash('sha256').update(currentCredentials).digest('hex') })
  save()
}
const unconfigured = async phase => {
  const result = await page.evaluate(async () => window.dawn.invoke('listCredentials', {}))
  expect(result.ok).toBe(true); expect(result.data.configured).toEqual([])
  const value = { phase, configured: result.data.configured, credentialFileExists: existsSync(join(profile, 'credentials.json')) }
  expect(value.credentialFileExists).toBe(false)
  receipt.unconfiguredSnapshots.push(value); save()
  return value
}
const closeApp = async () => {
  if (!app) return
  const current = app, child = current.process(); app = undefined
  let timer
  try {
    await Promise.race([current.close(), new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Isolated packaged app did not close in 10 seconds')), 10_000) })])
    expect(child.signalCode).toBeNull(); expect(child.exitCode).toBe(0)
    receipt.normalCloses++
  } catch (error) {
    // Only this launch's owned child tree; a forced close remains a failed test.
    if (child.exitCode === null && child.signalCode === null) {
      killOwnedProcessTree(child)
      await new Promise(resolve => { const deadline = setTimeout(resolve, 2_000); deadline.unref(); child.once('close', () => { clearTimeout(deadline); resolve() }) })
    }
    throw error
  } finally { clearTimeout(timer) }
}
const launch = async () => {
  app = await _electron.launch({ timeout: 60_000, executablePath, args: [`--user-data-dir=${profile}`, '--use-mock-keychain', '--password-store=basic'], env: {
    ...process.env, DAWN_DEV_SERVER: '', ECOAI_ELECTRON_EXIT_DIAGNOSTICS_DIR: join(profile, 'exit-diagnostics'), DAWN_ELECTRON_EXIT_DIAGNOSTICS_DIR: join(profile, 'exit-diagnostics'), DAWN_CONFIG: config, DAWN_DB: database, DAWN_MODELS_JSON: modelFile,
    DAWN_SKIP_CREDENTIAL_GATE: '1', DAWN_HIDE_WINDOW: '1', DAWN_CREDENTIAL_SOURCE: '', DAWN_FAKE_NOTIFY: '1',
    DAWN_UPDATE_FEED: releases.url, DAWN_DEFAULT_WORKSPACE: workspace, DAWN_SCRATCH_ROOT: join(profile, 'scratch'),
    DAWN_DOWNLOADS: join(profile, 'downloads'), DAWN_CLI_HOME: join(profile, 'cli'), DAWN_SKILLS_DIR: join(profile, 'skills'),
    DAWN_MEMORIES_DIR: join(profile, 'memories'), DAWN_AGENTS_DIR: join(profile, 'agents'),
    DAWN_ONBOARDING_INSTALLATION_ID: 'must-not-override-packaged-identity',
  } })
  receipt.launches++
  const actual = await app.evaluate(({ app }) => ({ packaged: app.isPackaged, userData: app.getPath('userData'), mockKeychain: app.commandLine.hasSwitch('use-mock-keychain'), version: app.getVersion() }))
  expect(actual.packaged).toBe(true); expect(actual.mockKeychain).toBe(true)
  expect(realpathSync(actual.userData)).toBe(realpathSync(profile))
  page = await app.firstWindow()
  await page.addInitScript(() => localStorage.setItem('dawn.global.lang', 'zh'))
  await page.reload()
  expect(new URL(page.url()).protocol).toBe('file:')
  expect(realpathSync(fileURLToPath(page.url()))).toBe(realpathSync(join(bundle, 'Contents', 'Resources', 'app', 'dist', 'ui', 'index.html')))
  receipt.packagedPageLoads++
  receipt.runtimeVersions.push({ profile: basename(profile), version: actual.version })
  return actual
}
const replaceBundle = label => {
  const previous = join(dir, `${label}.app`)
  renameSync(bundle, previous); mkdirSync(bundle); renameSync(join(previous, 'Contents'), join(bundle, 'Contents'))
}
try {
  execFileSync('/bin/cp', ['-cR', sourceBundle, bundle])
  mkdirSync(workspace)
  server = await startMockInferenceServer()
  releases = startFakeReleaseFeed({ version: '0.0.0' }); await releases.已就绪
  writeFileSync(modelFile, JSON.stringify(mockModelsJson(server.url)))
  selectProfile('returning-user')
  await launch()
  const firstId = await installation(); expect(firstId).toMatch(/^[a-f0-9]{64}$/)
  await expect(wizard().getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeVisible()
  await snapshot('01-fresh-welcome.png')
  checked('fresh-welcome')
  await wizard().getByRole('button', { name: '下一页', exact: true }).click()
  await wizard().getByRole('button', { name: '下一页', exact: true }).click()
  await wizard().getByLabel('服务商', { exact: true }).selectOption('deepseek')
  await wizard().getByLabel('API key', { exact: true }).fill('fixture-packaged-key')
  await wizard().getByRole('button', { name: '保存', exact: true }).click()
  await expect(wizard()).toContainText('已填 deepseek')
  await expect(wizard()).toContainText('第 3 步，共 4 步')
  await wizard().getByRole('button', { name: '下一页', exact: true }).click()
  await expect(wizard().getByRole('heading', { name: '连接你的计算环境' })).toBeVisible()
  await wizard().getByRole('button', { name: '跳过，继续使用', exact: true }).click()
  await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  retainedTaskId = await page.evaluate(async workspace => {
    localStorage.setItem('onboarding-test-preserved', 'existing-user-data')
    const result = await window.dawn.invoke('createTask', { agentId: 'ds-chat', workspace })
    if (!result.ok) throw new Error(`Fixture task failed: ${JSON.stringify(result.error)}`)
    return result.data.taskId
  }, workspace)
  retainedConfig = readFileSync(config)
  retainedCredentialBytes = readFileSync(join(profile, 'credentials.json'))
  expect(JSON.parse(retainedCredentialBytes.toString('utf8')).encrypted).toBe(true)
  expect(retainedCredentialBytes.includes(Buffer.from('fixture-packaged-key'))).toBe(false)
  receipt.retainedTaskId = retainedTaskId; receipt.retainedConfigSha256 = createHash('sha256').update(retainedConfig).digest('hex')
  receipt.retainedCredentialSha256 = createHash('sha256').update(retainedCredentialBytes).digest('hex')
  await retained('seeded-user')
  await closeApp(); await launch()
  expect(await installation()).toBe(firstId); await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  await retained('accepted-restart'); checked('accepted-restart')
  await closeApp()
  const helper = join(dir, 'production-installer.mjs')
  await build({ stdin: { contents: 'export {本机安装器} from "./src/update/本机安装器.ts";', resolveDir: resolve(import.meta.dirname, '..') }, outfile: helper, bundle: true, platform: 'node', format: 'esm' })
  const { 本机安装器 } = await import(pathToFileURL(helper).href)
  const version = JSON.parse(readFileSync(join(bundle, 'Contents', 'Resources', 'app', 'package.json'), 'utf8')).version
  const zip = join(dir, 'production-update.zip'), physicalBefore = cloneIdentity()
  execFileSync('/usr/bin/ditto', ['-c', '-k', '--keepParent', sourceBundle, zip])
  let callbackInstalledId
  const installer = 本机安装器({ 下载目录: join(dir, 'update'), 应用路径: bundle, 重启: () => {}, 已安装: () => {
    callbackInstalledId = cloneIdentity()
    preserveUpdatedOnboarding(join(profile, 'onboarding-installation.json'), firstId, callbackInstalledId)
  } })
  await installer.换包({ 方式: 'mac-zip', 包路径: zip, 期望版本: version, 当前版本: version })
  const physicalAfter = cloneIdentity(), backupExists = existsSync(`${bundle}.old-${version}`)
  expect(physicalAfter).not.toBe(physicalBefore); expect(callbackInstalledId).toBe(physicalAfter); expect(backupExists).toBe(true)
  receipt.productionUpdate = { sourceMethod: '本机安装器.换包', physicalBefore, physicalAfter, callbackInstalledId, backupExists, version }
  await launch()
  expect(await installation()).toBe(firstId); await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  await retained('production-mac-zip'); await snapshot('05-production-mac-zip.png'); checked('production-mac-zip')
  await closeApp()
  replaceBundle('before-automatic-update')
  preserveUpdatedOnboarding(join(profile, 'onboarding-installation.json'), firstId, getInstallationId({
    platform: 'darwin', executablePath, entryPath: join(bundle, 'Contents', 'Resources', 'app', 'dist', 'electron', 'main.js'), resourcesPath: join(bundle, 'Contents', 'Resources'),
  }))
  await launch()
  expect(await installation()).toBe(firstId); await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  await retained('simulated-automatic-update'); checked('simulated-automatic-update')
  await closeApp()
  replaceBundle('before-manual-reinstall')
  await launch()
  const reinstalledId = await installation(); expect(reinstalledId).not.toBe(firstId)
  await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  await expect.poll(() => page.evaluate(async () => (await window.dawn.invoke('listCredentials', {})).data), { timeout: 20_000 })
    .toMatchObject({ configured: ['deepseek'], verified: true })
  await snapshot('02-reinstalled-retained.png')
  await retained('manual-reinstall'); checked('manual-reinstall')
  await page.getByRole('button', { name: '导航栏', exact: true }).click()
  await expect(wizard().getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('dawn.global.setupSkipped'))).toBe('1')
  await snapshot('03-manual-reopened.png')
  await wizard().getByRole('button', { name: '下一页', exact: true }).click()
  await closeApp(); await launch()
  expect(await installation()).toBe(reinstalledId); await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  await retained('manual-reopen-restart'); checked('manual-reopen-restart')
  await page.getByRole('button', { name: '导航栏', exact: true }).click()
  await expect(wizard().getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeVisible()
  await wizard().getByRole('button', { name: '下一页', exact: true }).click()
  await wizard().getByRole('button', { name: '下一页', exact: true }).click()
  await expect(wizard()).toContainText('已填 deepseek')
  await snapshot('07-retained-key-wizard.png')
  await wizard().getByRole('button', { name: '下一页', exact: true }).click()
  await expect(wizard().getByRole('heading', { name: '连接你的计算环境' })).toBeVisible()
  await wizard().getByRole('button', { name: /^(开始使用 →|跳过，继续使用)$/ }).click()
  await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  await retained('manual-finish-retained-key'); checked('manual-finish-retained-key')
  await closeApp()
  const overlayBefore = cloneIdentity(), directoryInodeBefore = String(statSync(bundle, { bigint: true }).ino)
  execFileSync('/usr/bin/ditto', [sourceBundle, bundle])
  const overlayAfter = cloneIdentity(), directoryInodeAfter = String(statSync(bundle, { bigint: true }).ino)
  expect(directoryInodeAfter).toBe(directoryInodeBefore); expect(overlayAfter).not.toBe(overlayBefore)
  receipt.inPlaceOverwrite = { physicalBefore: overlayBefore, physicalAfter: overlayAfter, directoryInodeBefore, directoryInodeAfter }
  await launch()
  const overwrittenId = await installation(); expect(overwrittenId).not.toBe(reinstalledId)
  await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  await retained('in-place-overwrite'); await snapshot('06-inplace-overwrite.png'); checked('in-place-overwrite')
  const flagsBeforeRestart = await page.evaluate(() => {
    const flags = () => Object.keys(localStorage).filter(key => key.startsWith('dawn.global.onboardingDone') || key.startsWith('dawn.global.setupSkipped'))
    for (const key of flags()) localStorage.removeItem(key)
    return flags()
  })
  expect(flagsBeforeRestart).toEqual([])
  await closeApp(); await launch()
  await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  await retained('credential-only-restart')
  receipt.credentialOnly = { flagsBeforeRestart, credentialSha256: receipt.retainedCredentialSha256 }
  await snapshot('09-credential-only-home.png'); checked('credential-only-restart')
  await closeApp()
  const physicalBeforeVersion = cloneIdentity(), appPackage = join(bundle, 'Contents', 'Resources', 'app', 'package.json')
  const pkg = JSON.parse(readFileSync(appPackage, 'utf8')), match = /^(\d+)\.(\d+)\.(\d+)$/.exec(pkg.version)
  if (!match) throw new Error('Version-change acceptance requires a stable semantic input version')
  const changedVersion = `${match[1]}.${match[2]}.${Number(match[3]) + 1}`, plist = join(bundle, 'Contents', 'Info.plist')
  pkg.version = changedVersion; writeFileSync(appPackage, JSON.stringify(pkg, null, 2))
  for (const field of ['CFBundleShortVersionString', 'CFBundleVersion']) {
    execFileSync('/usr/libexec/PlistBuddy', ['-c', `Set :${field} ${changedVersion}`, plist], { stdio: 'pipe' })
    expect(execFileSync('/usr/libexec/PlistBuddy', ['-c', `Print :${field}`, plist], { encoding: 'utf8' }).trim()).toBe(changedVersion)
  }
  // Re-sign only the owned clone; preserve its existing hardened runtime and entitlements.
  execFileSync('/usr/bin/codesign', ['--force', '--deep', '--sign', '-', '--preserve-metadata=entitlements,flags,runtime', bundle], { stdio: 'pipe' })
  expect(signatureValid(bundle)).toBe(true)
  const physicalAfterVersion = cloneIdentity(), changedLaunch = await launch()
  expect(changedLaunch.version).toBe(changedVersion); expect(physicalAfterVersion).not.toBe(physicalBeforeVersion)
  await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  await retained('signed-version-change')
  receipt.signedVersionChange = { before: version, after: changedVersion, runtimeVersion: changedLaunch.version, signatureValid: true, physicalBefore: physicalBeforeVersion, physicalAfter: physicalAfterVersion }
  await snapshot('10-signed-version-home.png'); checked('signed-version-change')
  await closeApp()
  replaceBundle('before-versioned-reinstall')
  const physicalAfterVersionReinstall = cloneIdentity(), reinstalledLaunch = await launch()
  expect(physicalAfterVersionReinstall).not.toBe(physicalAfterVersion); expect(reinstalledLaunch.version).toBe(changedVersion)
  expect(signatureValid(bundle)).toBe(true)
  await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  await retained('versioned-manual-reinstall')
  receipt.versionedReinstall = { runtimeVersion: reinstalledLaunch.version, physicalBefore: physicalAfterVersion, physicalAfter: physicalAfterVersionReinstall }
  checked('versioned-manual-reinstall')
  await closeApp()
  selectProfile('new-user'); await launch()
  expect(await installation()).toBe(physicalAfterVersionReinstall)
  await expect(wizard().getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeVisible()
  expect((await page.evaluate(async () => (await window.dawn.invoke('listCredentials', {})).data)).configured).toEqual([])
  expect(await page.evaluate(() => localStorage.getItem('onboarding-test-preserved'))).toBeNull()
  await snapshot('04-independent-user-welcome.png')
  checked('independent-user')
  const legacyConfig = readFileSync(config)
  await page.evaluate(() => {
    localStorage.setItem('dawn.global.onboardingDone.legacy-install', '1')
    localStorage.setItem('onboarding-legacy-preserved', 'legacy-user-data')
  })
  await page.reload()
  await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  const migrated = await page.evaluate(() => ({ accepted: localStorage.getItem('dawn.global.onboardingDone'), legacy: localStorage.getItem('dawn.global.onboardingDone.legacy-install'), sentinel: localStorage.getItem('onboarding-legacy-preserved') }))
  expect(migrated).toEqual({ accepted: '1', legacy: '1', sentinel: 'legacy-user-data' })
  expect(readFileSync(config).equals(legacyConfig)).toBe(true)
  expect((await page.evaluate(async () => (await window.dawn.invoke('listCredentials', {})).data)).configured).toEqual([])
  receipt.legacyMigration = { ...migrated, configSha256: createHash('sha256').update(legacyConfig).digest('hex') }
  await snapshot('08-legacy-migration-home.png'); checked('legacy-completion-migration')
  await closeApp()
  selectProfile('legacy-completed-version-user'); await launch()
  const versionConfig = readFileSync(config)
  await expect(wizard().getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeVisible()
  await page.evaluate(() => {
    localStorage.setItem('dawn.global.onboardingDone.legacy-install@0.0.6', '1')
    localStorage.setItem('dawn.global.setupSkipped.legacy-install@0.0.6', '1')
    localStorage.setItem('onboarding-version-preserved', 'legacy-version-user-data')
  })
  await page.reload(); await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  const versionFlags = await page.evaluate(() => ({ accepted: localStorage.getItem('dawn.global.onboardingDone'), done: localStorage.getItem('dawn.global.onboardingDone.legacy-install@0.0.6'), skipped: localStorage.getItem('dawn.global.setupSkipped.legacy-install@0.0.6'), sentinel: localStorage.getItem('onboarding-version-preserved'), nonVersionedCompletionKeys: Object.keys(localStorage).filter(key => key.startsWith('dawn.global.onboardingDone.') && !key.includes('@')) }))
  expect(versionFlags).toEqual({ accepted: '1', done: '1', skipped: '1', sentinel: 'legacy-version-user-data', nonVersionedCompletionKeys: [] })
  expect(readFileSync(config).equals(versionConfig)).toBe(true)
  await unconfigured('legacy-version-completion')
  receipt.legacyVersionMigration = { ...versionFlags, configSha256: createHash('sha256').update(versionConfig).digest('hex') }
  await snapshot('14-legacy-version-home.png'); checked('legacy-version-flags-migration')
  await closeApp()
  selectProfile('no-model-user'); await launch()
  const noModelConfig = readFileSync(config)
  await expect(wizard().getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeVisible()
  await unconfigured('fresh-unfinished')
  await closeApp(); await launch()
  await expect(wizard().getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeVisible()
  await unconfigured('unfinished-restart'); await snapshot('11-unfinished-restart.png'); checked('fresh-unfinished-restart')
  await wizard().getByRole('button', { name: '下一页', exact: true }).click()
  await wizard().getByRole('button', { name: '下一页', exact: true }).click()
  await wizard().getByRole('button', { name: '稍后配置', exact: true }).click()
  await wizard().getByRole('button', { name: '跳过，继续使用', exact: true }).click()
  await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  await unconfigured('model-free-skip')
  await closeApp(); await launch()
  await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  expect(readFileSync(config).equals(noModelConfig)).toBe(true)
  receipt.unconfiguredRestart = await unconfigured('model-free-skip-restart')
  await snapshot('12-model-free-skip-home.png'); checked('model-free-skip-restart')
  await closeApp()
  selectProfile('legacy-skipped-user'); await launch()
  const skippedConfig = readFileSync(config)
  await expect(wizard().getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeVisible()
  await page.evaluate(() => {
    localStorage.setItem('dawn.global.setupSkipped.only-skipped-install@0.0.6', '1')
    localStorage.setItem('onboarding-skip-preserved', 'legacy-skipped-user-data')
  })
  await page.reload(); await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  const skippedMigration = await page.evaluate(() => ({ accepted: localStorage.getItem('dawn.global.setupSkipped'), legacy: localStorage.getItem('dawn.global.setupSkipped.only-skipped-install@0.0.6'), sentinel: localStorage.getItem('onboarding-skip-preserved'), completionKeys: Object.keys(localStorage).filter(key => key.startsWith('dawn.global.onboardingDone')) }))
  expect(skippedMigration).toEqual({ accepted: '1', legacy: '1', sentinel: 'legacy-skipped-user-data', completionKeys: [] })
  expect(readFileSync(config).equals(skippedConfig)).toBe(true)
  await unconfigured('legacy-skipped-migration')
  receipt.legacySkippedMigration = { ...skippedMigration, configSha256: createHash('sha256').update(skippedConfig).digest('hex') }
  await snapshot('13-legacy-skipped-home.png'); checked('legacy-skipped-version-migration')
  receipt.firstId = firstId; receipt.reinstalledId = reinstalledId; scenariosPassed = true
} finally {
  let closeSucceeded = false
  try { await closeApp(); closeSucceeded = true } finally {
    const services = await Promise.allSettled([server?.close(), releases?.close()])
    rmSync(dir, { recursive: true, force: true })
    receipt.privateRootRemoved = true
    receipt.sourceSignatureValid = sourceSignatureValid()
    receipt.sourceUnchanged = initialIdentity === sourceIdentity() && JSON.stringify(initialBytes) === JSON.stringify(sourceBytes()) && receipt.sourceSignatureValid
    receipt.passed = scenariosPassed && closeSucceeded && receipt.normalCloses === receipt.launches && receipt.packagedPageLoads === receipt.launches && services.every(result => result.status === 'fulfilled') && receipt.sourceUnchanged
    receipt.stage = receipt.passed ? 'completed' : 'failed'
    writeFileSync(join(evidence, 'acceptance.json'), JSON.stringify(receipt, null, 2), { mode: 0o600 })
    expect(receipt.sourceUnchanged).toBe(true)
  }
}
if (!receipt.passed) throw new Error('Packaged acceptance or cleanup failed; inspect acceptance.json')
console.log('PASS: packaged onboarding handles unfinished, model-free and legacy users; exact credential bytes, task, config and storage survive restarts, signed version changes, production mac-zip and bundle replacements.')
console.log(`Evidence: ${evidence}`)
