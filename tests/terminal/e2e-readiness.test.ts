import { expect, it } from 'vitest'
import { terminalReady } from '../../e2e/helpers/terminal-ready.js'
it.each(['user $ \x07', 'user % ', 'user # ', 'user $ \x1b[s\x1b[40Gright prompt\x1b[u'])('终端测试按真实光标前提示符判准备好：%j', async raw => {
  expect(await terminalReady(raw)).toBe(true)
})
it.each(['running...', 'user $ unsubmitted', '\x1b[?1049huser $ '])('未提交输入和全屏程序不判作空闲 Shell：%j', async raw => {
  expect(await terminalReady(raw)).toBe(false)
})
