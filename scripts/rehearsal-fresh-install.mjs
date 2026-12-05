/** Current full onboarding flow, shared by isolated and real-provider rehearsals. */
import { expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, realpathSync, existsSync, readdirSync, rmSync, chmodSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { mockModelsJson, CANNED_REPLY } from './mock-inference-server.mjs'
import { freshInstallTool } from './mock-fresh-install.mjs'
import { FRESH_KERNEL_CODE, verifyFreshKernelEvidence } from './rehearsal-fresh-proof.mjs'
import { startFakeReleaseFeed } from './fake-release-feed.mjs'
import { startRehearsalModel, rehearsalEnvironment, serializeRehearsalError } from './rehearsal-fixture.mjs'
import { createNativeRehearsal } from './rehearsal-native-app.mjs'
import { configureRehearsalKey, sendRehearsalMessage, rehearsalInput } from './rehearsal-ui.mjs'

const within = (parent, child) => { const part = relative(parent, child); return part === '' || (part !== '..' && !part.startsWith(`..${sep}`) && !isAbsolute(part)) }
const canonicalDestination = input => {
  const missing = []; let current = resolve(input)
  while (!existsSync(current)) { missing.unshift(basename(current)); current = dirname(current) }
  return join(realpathSync(current), ...missing)
}
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const pause = ms => new Promise(resolve => setTimeout(resolve, ms))
const invoke = (page, op, input = {}) => page.evaluate(async ({ op, input }) => {
  const result = await window.dawn.invoke(op, input)
  if (!result.ok) throw new Error(`${op}: ${JSON.stringify(result.error)}`)
  return result.data
}, { op, input })

async function kernelMessage(page, text, expectedReply, receipt) {
  // This grants the actual UI request; it never executes code instead of the native agent.
  let settled = false, answer, failure
  const pending = sendRehearsalMessage(page, text, expectedReply).then(value => { answer = value; settled = true }, error => { failure = error; settled = true })
  while (!settled) {
    const card = page.locator('.perm-card:visible')
    if (await card.count()) {
      if (receipt.kernelApprovals) throw new Error('Unexpected additional fresh-kernel permission')
      receipt.kernelApprovals = 1; receipt.kernelPermission = await card.innerText()
      await card.focus(); await card.press('Enter')
    }
    await pause(100)
  }
  await pending
  if (failure) throw failure
  return answer
}

export async function runFreshInstall({ executable, output, python, isolated = true, liveKey }) {
  if (!executable || !isAbsolute(executable) || !output || !isAbsolute(output) || (python && !isAbsolute(python))) throw new Error('Usage: --isolated <packaged-executable> <external-evidence-directory> [--python <absolute-python>] (absolute paths)')
  if (process.platform !== 'darwin') throw new Error('Fresh rehearsal requires a macOS packaged executable')
  if (!isolated && !liveKey) throw new Error('Live fresh rehearsal requires a real provider credential')
  const sourceExe = realpathSync(executable), sourceBundle = dirname(dirname(dirname(sourceExe)))
  if (!sourceBundle.endsWith('.app')) throw new Error('Expected an executable inside a .app bundle')
  const evidence = canonicalDestination(output), repo = realpathSync(resolve(import.meta.dirname, '..'))
  if (within(repo, evidence) || within(sourceBundle, evidence)) throw new Error('Evidence must be outside the checkout and input bundle')
  if (existsSync(evidence) && readdirSync(evidence).length) throw new Error('Evidence directory must be empty')
  execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', sourceBundle], { stdio: 'pipe' })
  const version = JSON.parse(readFileSync(join(sourceBundle, 'Contents/Resources/app/package.json'), 'utf8')).version
  mkdirSync(evidence, { recursive: true, mode: 0o700 }); chmodSync(evidence, 0o700)
  const samples = [sourceExe, join(sourceBundle, 'Contents/Info.plist'), join(sourceBundle, 'Contents/Resources/app/dist/electron/main.js'), join(sourceBundle, 'Contents/Resources/app/dist/ui/index.html'), join(sourceBundle, 'Contents/_CodeSignature/CodeResources')]
  const sourceHashes = () => Object.fromEntries(samples.map(file => [relative(sourceBundle, file), sha(readFileSync(file))]))
  // Electron/Node24 rejects macOS Unix socket paths under deeply nested inherited TMPDIR.
  const before = sourceHashes(), root = mkdtempSync(join(realpathSync('/tmp'), 'ecoai-fresh-'))
  const key = isolated ? `owned-fresh-${randomUUID()}` : liveKey
  const receipt = { passed: false, stage: 'preparing', isolated, sourceBefore: before, sourceCheckCoverage: Object.keys(before), checks: [], authorization: [], modelApiKeyOverride: false, privateRootRemoved: false, homeUnchanged: true }
  const save = () => writeFileSync(join(evidence, 'acceptance.json'), JSON.stringify(receipt, null, 2).replaceAll(key, '[rehearsal-key]'), { mode: 0o600 })
  const checked = id => { receipt.checks.push(id); receipt.stage = id; save() }
  let native, page, fixture, feed, primary, failed = false
  const cleanupErrors = [], profile = join(root, 'profile'), bundle = join(root, 'EcoAI-Science.app'), workspace = join(root, 'workspace')
  const shot = name => page.screenshot({ path: join(evidence, name) })
  try {
    execFileSync('/bin/cp', ['-cR', sourceBundle, bundle])
    mkdirSync(profile, { mode: 0o700 }); mkdirSync(workspace)
    let models = '', baseUrl
    if (isolated) {
      fixture = await startRehearsalModel(receipt, key, { toolCall: freshInstallTool }); baseUrl = fixture.url
      receipt.stage = 'authorization-proxy-control'
      const rejected = await fetch(`${baseUrl}/chat/completions`, { method: 'POST', body: '{}' })
      expect(rejected.status).toBe(401); await rejected.text()
      const config = mockModelsJson(baseUrl); delete config.providers.deepseek.apiKey
      expect(Object.hasOwn(config.providers.deepseek, 'apiKey')).toBe(false)
      models = join(root, 'models.json'); writeFileSync(models, JSON.stringify(config))
    }
    feed = startFakeReleaseFeed({ version, packageBytes: 512 * 1024 }); await feed.已就绪
    const env = rehearsalEnvironment({ root, profile, models, workspace, feedUrl: feed.url })
    Object.assign(env, { HISTFILE: join(root, 'shell-history'), PYTHON_HISTORY: join(root, 'python-history'), R_HISTFILE: join(root, 'r-history') })
    expect(env.HOME).toBe(process.env.HOME)
    native = await createNativeRehearsal({ executablePath: join(bundle, 'Contents/MacOS', basename(sourceExe)), profile, env, receipt, mockKeychain: isolated })
    ;({ page } = await native.launch(version))
    page.setDefaultTimeout(30_000)
    await page.evaluate(() => {
      window.__freshNotices = []
      const capture = () => { for (const node of document.querySelectorAll('.status-notice-text')) if (!window.__freshNotices.includes(node.textContent)) window.__freshNotices.push(node.textContent) }
      new MutationObserver(capture).observe(document.body, { childList: true, subtree: true }); capture()
    })
    await page.locator('.setup-wizard').waitFor({ timeout: 5_000 }); await shot('01-welcome.png')
    receipt.stage = 'configuring-key'
    let selectedPython
    await configureRehearsalKey(page, {
      key, expectedBaseUrl: baseUrl,
      beforeSave: async ({ keyInput }) => {
        const start = performance.now()
        await pause(10_000) // Deliberate retention interval, not a readiness heuristic.
        expect(await keyInput.inputValue()).toBe(key)
        receipt.keyRetainedMs = performance.now() - start
        expect(receipt.keyRetainedMs).toBeGreaterThanOrEqual(10_000)
        await shot('02-key-retained.png')
      },
      setupEnvironment: async ({ wizard }) => {
        receipt.probedInterpreters = await invoke(page, 'probeInterpreters')
        selectedPython = python ?? receipt.probedInterpreters.python.find(item => item.kernelPackage === 'present')?.path
        if (!selectedPython) throw new Error('No probed Python with ipykernel; supply --python explicitly')
        receipt.pythonSelection = python ? 'explicit-ui-path' : 'probed-kernel-candidate-via-ui'
        await wizard.getByRole('button', { name: /^(更换 Python 路径|Change Python path)$/ }).click()
        const dialog = wizard.getByRole('dialog', { name: /^(选择 Python 环境|Choose Python environment)$/ })
        await dialog.getByRole('button', { name: /^(粘贴路径…|Paste full path…)$/ }).click()
        await dialog.getByLabel(/^(可执行文件的完整路径|Full executable path)$/).fill(selectedPython)
        await dialog.getByRole('button', { name: /^(用这个|Use this)$/ }).click()
        await dialog.waitFor({ state: 'detached', timeout: 60_000 })
        receipt.savedInterpreters = await invoke(page, 'getInterpreters')
        expect(receipt.savedInterpreters.python).toBe(selectedPython)
        await shot('03-environment.png')
      },
    })
    const credentials = readFileSync(join(profile, 'credentials.json'), 'utf8')
    expect(JSON.parse(credentials).encrypted).toBe(true); expect(credentials.includes(key)).toBe(false)
    receipt.credentialMetadata = await invoke(page, 'listCredentials')
    expect(receipt.credentialMetadata.configured).toContain('deepseek')
    checked('current-wizard-encrypted-credential-and-python')
    receipt.completedReply = await sendRehearsalMessage(page, isolated ? 'Owned fresh completed chat' : 'Reply with exactly one word: OK', isolated ? CANNED_REPLY : 'OK')
    if (!isolated) expect(receipt.completedReply).toBe('OK')
    checked('completed-authorized-chat'); await shot('04-chat.png')
    const input = rehearsalInput(page)
    await input.fill('Owned harmless draft for Polish availability')
    const add = page.getByRole('button', { name: /^(添加内容|Add content)$/ })
    await add.click()
    await page.getByRole('menuitem', { name: /^(优化输入|Polish input)$/ }).click()
    const modes = page.getByRole('menuitemradio')
    await expect(modes).toHaveCount(3)
    for (const mode of await modes.all()) await expect(mode).toBeEnabled()
    await shot('04-polish.png')
    await page.keyboard.press('Escape'); await add.click(); await input.fill('')
    checked('polish-available-with-draft')
    receipt.kernelReply = await kernelMessage(page, `Owned fresh kernel: Use run_code with language python and EXACTLY the following code, then report its output.\n${FRESH_KERNEL_CODE}`, isolated ? CANNED_REPLY : undefined, receipt)
    // A standalone chat has no workspace tab strip. This private profile contains only the UI-created chat.
    const tasks = (await invoke(page, 'listTasks')).filter(task => task.sessionId)
    expect(tasks).toHaveLength(1); receipt.task = tasks[0]
    const snapshot = await invoke(page, 'subscribeSession', { sessionId: tasks[0].sessionId })
    writeFileSync(join(evidence, 'kernel-items.json'), JSON.stringify(snapshot.items, null, 2).replaceAll(key, '[rehearsal-key]'), { mode: 0o600 })
    receipt.kernel = verifyFreshKernelEvidence(snapshot.items, selectedPython)
    checked('actual-python-kernel-output'); await shot('05-kernel.png')
    const terminal = page.getByRole('button', { name: /^(终端面板|Terminal panel)$/ })
    if (await terminal.getAttribute('aria-pressed') !== 'true') await terminal.click()
    const target = join(workspace, 'fresh-terminal-proof.txt'), bytes = 'FRESH_TERMINAL_OK\n'
    const shellQuote = value => `'${value.replaceAll("'", "'\\''")}'`
    const terminalInput = page.locator('.term-host:visible .xterm-helper-textarea')
    await terminalInput.waitFor({ state: 'attached', timeout: 30_000 }); await terminalInput.focus()
    await page.keyboard.type(`printf '%s\\n' 'FRESH_TERMINAL_OK' > ${shellQuote(target)}`); await page.keyboard.press('Enter')
    await expect.poll(() => existsSync(target) ? readFileSync(target, 'utf8') : '', { timeout: 20_000 }).toBe(bytes)
    receipt.terminal = { content: readFileSync(target, 'utf8'), sha256: sha(readFileSync(target)), actualDiskEffect: true }
    checked('actual-terminal-file-effect'); await shot('06-terminal.png')
    if (!await page.locator('.settings-nav').count()) {
      if (!await page.locator('.settings-column').count()) await page.getByRole('button', { name: /^(设置|Settings)$/ }).click()
      await page.getByRole('button', { name: /^(展开|Expand)$/ }).click()
    }
    await page.locator('.settings-nav').getByRole('button', { name: /^(内核|Kernel)$/ }).click()
    const pythonGroup = page.getByRole('group', { name: /^(Python 解释器|Python interpreter)$/ })
    await expect(pythonGroup.getByRole('textbox', { name: /^(Python 解释器|Python interpreter)$/ })).toHaveValue(selectedPython)
    expect((await invoke(page, 'getInterpreters')).python).toBe(selectedPython)
    receipt.settingsPython = selectedPython
    receipt.uiNotices = await page.evaluate(() => window.__freshNotices)
    checked('settings-python-path'); await shot('07-settings.png')
    await native.close()
    if (isolated) {
      expect(receipt.authorization.filter(item => !item.allowed)).toEqual([{ stage: 'authorization-proxy-control', allowed: false }])
      expect(receipt.authorization.some(item => item.stage === 'current-wizard-encrypted-credential-and-python' && item.allowed)).toBe(true)
    }
    receipt.passed = true
  } catch (error) {
    failed = true; primary = error
    try { if (page) receipt.uiNotices = await page.evaluate(() => window.__freshNotices) } catch {}
    try { if (page) await shot('failure.png') } catch {}
  } finally {
    for (const resource of [native && { close: () => native.cleanup() }, feed, fixture]) {
      if (resource) { try { await resource.close() } catch (error) { cleanupErrors.push(error) } }
    }
    if (fixture) receipt.finalRequestEvidence = fixture.snapshot()
    try {
      receipt.sourceAfter = sourceHashes(); expect(receipt.sourceAfter).toEqual(before)
      execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', sourceBundle], { stdio: 'pipe' })
      receipt.sourceUnchanged = true
    } catch (error) { cleanupErrors.push(error) }
    try { rmSync(root, { recursive: true, force: true }) } catch (error) { cleanupErrors.push(error) }
    receipt.privateRootRemoved = !existsSync(root)
    receipt.passed = receipt.passed && !failed && cleanupErrors.length === 0 && receipt.privateRootRemoved
    receipt.scope = isolated ? 'Actual packaged current onboarding, mock-keychain encrypted credential, local authorized model, actual Python kernel and PTY disk effect; no paid API/system-keychain/cold-OS claim' : 'Real provider and system keychain with private app data; HOME unchanged; no cold-OS claim'
    if (failed) receipt.primaryError = serializeRehearsalError(primary, key)
    receipt.cleanupErrors = cleanupErrors.map(error => serializeRehearsalError(error, key))
    try { save() } catch (error) { cleanupErrors.push(error) }
  }
  if (failed || cleanupErrors.length) {
    const errors = [...(failed ? [primary] : []), ...cleanupErrors].map(error => serializeRehearsalError(error, key))
    throw new Error(`Fresh rehearsal failed: ${JSON.stringify(errors)}`)
  }
  console.log(`Fresh rehearsal passed; evidence: ${evidence}`)
}
