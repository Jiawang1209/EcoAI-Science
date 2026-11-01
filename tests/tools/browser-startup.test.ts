import { beforeEach, expect, it, vi } from "vitest"
const mocks = vi.hoisted(() => ({ launch: vi.fn() }))
vi.mock("playwright-core", () => ({ chromium: { launch: mocks.launch } }))
beforeEach(() => { vi.resetModules(); mocks.launch.mockReset() })
function browser() {
  let connected = true
  const b = { isConnected: () => connected, close: vi.fn(async () => { connected = false }), newPage: vi.fn(async () => ({ on: vi.fn(), isClosed: () => false, url: () => "about:blank", goto: vi.fn(), close: vi.fn() })) }
  return b
}
it("两段会话同时首次打开只启动一台浏览器，关闭后资源全部回收", async () => {
  const s = await import("../../src/tools/browser/session.js")
  const b = browser(); let release!: () => void
  const gate = new Promise<void>(r => { release = r })
  mocks.launch.mockImplementation(async () => { await gate; return b })
  const a = s.开标签(undefined, "a"), c = s.开标签(undefined, "b")
  try {
    await vi.waitFor(() => expect(mocks.launch).toHaveBeenCalled())
    expect(mocks.launch).toHaveBeenCalledTimes(1)
  } finally { release(); await Promise.all([a, c]); await s.关浏览器() }
  expect(b.close).toHaveBeenCalledTimes(1)
  expect(s.列标签()).toEqual([])
})
it("启动过程中关闭会回收晚到浏览器，待开标签失败，后续可重新启动", async () => {
  const s = await import("../../src/tools/browser/session.js")
  const b = browser(); let release!: () => void
  const gate = new Promise<void>(r => { release = r })
  mocks.launch.mockImplementation(async () => { await gate; return b })
  const opening = s.开标签().catch(e => e)
  await vi.waitFor(() => expect(mocks.launch).toHaveBeenCalled())
  const closing = s.关浏览器()
  release(); const result = await opening; await closing
  expect(result).toBeInstanceOf(Error)
  expect(b.close).toHaveBeenCalledTimes(1)
  expect(b.newPage).not.toHaveBeenCalled()
  expect(s.状态().open).toBe(false)
  const next = browser(); mocks.launch.mockResolvedValue(next)
  await s.开标签(); expect(s.状态().open).toBe(true)
  await s.关浏览器(); expect(next.close).toHaveBeenCalledTimes(1)
})
it("所有频道启动失败后允许重试", async () => {
  const s = await import("../../src/tools/browser/session.js")
  mocks.launch.mockRejectedValue(new Error("missing"))
  await expect(s.开标签()).rejects.toThrow(/没探测到/)
  const b = browser(); mocks.launch.mockResolvedValue(b)
  await s.开标签(); await s.关浏览器()
  expect(b.close).toHaveBeenCalledTimes(1)
})
it("导航期间关闭，晚到导航不能报告打开成功或重建标签状态", async () => {
  const s = await import("../../src/tools/browser/session.js")
  const b = browser(), page = await b.newPage()
  let release!: () => void
  const gate = new Promise<void>(r => { release = r })
  page.goto.mockImplementation(async () => { await gate })
  b.newPage.mockResolvedValue(page); mocks.launch.mockResolvedValue(b)
  const opening = s.开标签('https://example.test').catch(error => error)
  await vi.waitFor(() => expect(page.goto).toHaveBeenCalled())
  await s.关浏览器(); release()
  expect(await opening).toBeInstanceOf(Error)
  expect(s.列标签()).toEqual([])
})
