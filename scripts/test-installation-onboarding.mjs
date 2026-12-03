/** Real macOS packaged acceptance; only a private clone/profile may be changed. */
import { _electron, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, renameSync, realpathSync, rmSync, existsSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { startMockInferenceServer, mockModelsJson } from './mock-inference-server.mjs'
import { startFakeReleaseFeed } from './fake-release-feed.mjs'
import { getInstallationId } from '../src/electron/installation-id.ts'
import { preserveUpdatedOnboarding } from '../src/electron/onboarding-installation-state.ts'
import { fileURLToPath } from 'node:url'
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
const receipt = { runId: randomUUID(), stage: 'preflight', passed: false, platform: process.platform, arch: process.arch, sourceUnchanged: false, privateRootRemoved: false, launches: 0, normalCloses: 0, packagedPageLoads: 0, sourceCheckCoverage: [] }
writeFileSync(join(evidence, 'acceptance.json'), JSON.stringify(receipt, null, 2), { mode: 0o600 })
const sourceResources = join(sourceBundle, 'Contents', 'Resources')
const sourceEntry = join(sourceResources, 'app', 'dist', 'electron', 'main.js')
const sourceIdentity = () => getInstallationId({ platform: 'darwin', executablePath: sourceExe, entryPath: sourceEntry, resourcesPath: sourceResources })
const sourceBytes = () => Object.fromEntries([sourceExe, sourceEntry, join(sourceBundle, 'Contents', 'Info.plist'), join(sourceResources, 'app', 'dist', 'ui', 'index.html'), join(sourceBundle, 'Contents', '_CodeSignature', 'CodeResources')]
  .map(file => [relative(sourceBundle, file), createHash('sha256').update(readFileSync(file)).digest('hex')]))
const sourceSignatureValid = () => {
  try { execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', sourceBundle], { stdio: 'pipe' }); return true } catch { return false }
}
if (!sourceSignatureValid()) throw new Error('Input package signature verification failed before acceptance')
const initialIdentity = sourceIdentity(), initialBytes = sourceBytes()
receipt.sourceCheckCoverage = Object.keys(initialBytes)
const dir = mkdtempSync(join(tmpdir(), 'ecoai-packaged-install-onboarding-'))
const bundle = join(dir, 'EcoAI-Science.app'), executablePath = join(bundle, 'Contents', 'MacOS', basename(sourceExe))
let app, page, server, releases, profile, config, database, scenariosPassed = false

const modelFile = join(dir, 'models.json'), workspace = join(dir, 'workspace')
const selectProfile = name => {
  profile = join(dir, name); mkdirSync(profile, { recursive: true, mode: 0o700 })
  config = join(profile, 'providers.yaml'); database = join(profile, 'dawn.db')
  writeFileSync(config, 'agents: {}\n')
}
const installation = () => page.evaluate(() => window.dawn.installationId)
const wizard = () => page.locator('.setup-wizard')
const home = () => page.getByRole('heading', { name: 'EcoAI-Science', exact: true })
const snapshot = name => page.screenshot({ path: join(evidence, name), animations: 'disabled' })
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
  const actual = await app.evaluate(({ app }) => ({ packaged: app.isPackaged, userData: app.getPath('userData'), mockKeychain: app.commandLine.hasSwitch('use-mock-keychain') }))
  expect(actual.packaged).toBe(true); expect(actual.mockKeychain).toBe(true)
  expect(realpathSync(actual.userData)).toBe(realpathSync(profile))
  page = await app.firstWindow()
  await page.addInitScript(() => localStorage.setItem('dawn.global.lang', 'zh'))
  await page.reload()
  expect(new URL(page.url()).protocol).toBe('file:')
  expect(realpathSync(fileURLToPath(page.url()))).toBe(realpathSync(join(bundle, 'Contents', 'Resources', 'app', 'dist', 'ui', 'index.html')))
  receipt.packagedPageLoads++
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
  await closeApp(); await launch()
  expect(await installation()).toBe(firstId); await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  await closeApp()
  replaceBundle('before-automatic-update')
  preserveUpdatedOnboarding(join(profile, 'onboarding-installation.json'), firstId, getInstallationId({
    platform: 'darwin', executablePath, entryPath: join(bundle, 'Contents', 'Resources', 'app', 'dist', 'electron', 'main.js'), resourcesPath: join(bundle, 'Contents', 'Resources'),
  }))
  await launch()
  expect(await installation()).toBe(firstId); await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  await closeApp()
  replaceBundle('before-manual-reinstall')
  await launch()
  const reinstalledId = await installation(); expect(reinstalledId).not.toBe(firstId)
  await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  await expect.poll(() => page.evaluate(async () => (await window.dawn.invoke('listCredentials', {})).data), { timeout: 20_000 })
    .toMatchObject({ configured: ['deepseek'], verified: true })
  await snapshot('02-reinstalled-retained.png')
  await page.getByRole('button', { name: '导航栏', exact: true }).click()
  await expect(wizard().getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('dawn.global.setupSkipped'))).toBe('1')
  await snapshot('03-manual-reopened.png')
  await closeApp(); await launch()
  expect(await installation()).toBe(reinstalledId); await expect(wizard()).toHaveCount(0); await expect(home()).toBeVisible()
  await closeApp()
  selectProfile('new-user'); await launch()
  expect(await installation()).toBe(reinstalledId)
  await expect(wizard().getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeVisible()
  expect((await page.evaluate(async () => (await window.dawn.invoke('listCredentials', {})).data)).configured).toEqual([])
  await snapshot('04-independent-user-welcome.png')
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
console.log('PASS: packaged identity remains independent; acceptance survives restarts and both simulated replacements; a new user still sees onboarding.')
console.log(`Evidence: ${evidence}`)
