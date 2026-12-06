/** The placeholder can contain a generated next-question suggestion after a reply. */
export const rehearsalInput = page => page.locator('textarea.composer-field:visible')

/** Current public UI steps shared by live-key and isolated handoff rehearsals. */
export async function configureRehearsalKey(page, { key, provider = 'deepseek', expectedBaseUrl, beforeSave, afterSave, setupEnvironment }) {
  const wizard = page.locator('.setup-wizard')
  await wizard.waitFor({ state: 'visible' })
  const next = () => wizard.getByRole('button', { name: /^(下一页|Next page)$/ })
  await next().click()
  await next().click()
  await wizard.getByLabel(/^(服务商|Provider)$/).selectOption(provider)
  if (expectedBaseUrl && await wizard.getByLabel('API URL', { exact: true }).inputValue() !== expectedBaseUrl) {
    throw new Error('Isolated wizard endpoint does not match the owned model service')
  }
  const keyInput = wizard.getByLabel('API key', { exact: true })
  await keyInput.fill(key)
  await beforeSave?.({ page, wizard, keyInput })
  await wizard.getByRole('button', { name: /^(保存|Save)$/ }).click()
  await wizard.locator('.sw-ok').waitFor({ state: 'visible', timeout: 60_000 })
  await afterSave?.({ page, wizard, keyInput })
  await next().click()
  await setupEnvironment?.({ page, wizard })
  await wizard.getByRole('button', { name: /^(跳过，继续使用|Proceed without setup|开始使用 →|Get started →)$/ }).click()
  await wizard.waitFor({ state: 'detached' })
}

export async function sendRehearsalMessage(page, text, expectedReply) {
  if (await page.locator('.app-home').isVisible()) {
    await page.locator('.app-home').getByRole('button', { name: /^(新建对话|New chat|New conversation)$/ }).click()
  }
  const turns = page.locator('.turns .turn.agent'), before = await turns.count()
  const input = rehearsalInput(page)
  await input.fill(text)
  await input.press('Enter')
  const reply = turns.nth(before)
  await reply.waitFor({ state: 'visible', timeout: 90_000 })
  // Copy is rendered only for final turns; a visible streaming/thinking container is insufficient.
  await reply.getByRole('button', { name: /^(复制这段回答|Copy this reply)$/ }).waitFor({ state: 'visible', timeout: 90_000 })
  const answer = (await reply.locator('.bubble').innerText()).trim()
  if (!answer || (expectedReply && !answer.includes(expectedReply))) throw new Error('Rehearsal did not receive the expected completed answer')
  return answer
}

export async function downloadRehearsalUpdate(page, { readyTimeoutMs = 60_000 } = {}) {
  await page.locator('.update-row').waitFor({ state: 'visible', timeout: 30_000 })
  await page.locator('.update-download-icon').click()
  await page.getByRole('button', { name: /^(重启并更新|Restart and update)$/ }).waitFor({ state: 'visible', timeout: readyTimeoutMs })
}
