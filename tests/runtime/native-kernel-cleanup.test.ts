import { afterEach, expect, it, vi } from "vitest"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { NativeRuntime } from "../../src/runtime/native.js"
import type { AgentEvent } from "../../src/runtime/types.js"
const dirs: string[] = []
afterEach(() => { dirs.splice(0).forEach(dir => rmSync(dir, { recursive: true, force: true })) })

it.each([false, true])("Native stop 同步开始并等待内核清理，active=%s", async active => {
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  const cleanup = vi.fn(() => gate)
  const rt = new NativeRuntime({ kernels: { 能起远端: () => false, 收: cleanup } as never, provenance: false, checkpoints: false,
    credentials: { read: async () => ({ type: "api_key", key: "offline" }), list: async () => [], modify: async () => undefined, delete: async () => {} } })
  if (active) {
    const dir = mkdtempSync(join(tmpdir(), "dawn-native-cleanup-")); dirs.push(dir)
    await rt.start({ sessionId: "s", workspace: dir, sessionDir: join(dir, ".dawn"), native: { provider: "deepseek", model: "deepseek-flash" } })
  }
  let stopped = false
  const closing = rt.stop("s").then(() => { stopped = true })
  try {
    expect(cleanup).toHaveBeenCalledWith("s")
    await new Promise(resolve => setImmediate(resolve))
    expect(stopped).toBe(false)
  } finally { release(); await closing }
})

it("Native stop 把内核待清理原因交给观察者并记录日志", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {})
  const reason = "不再接回；远端进程尚未确认停止，重连后清理残留"
  const rt = new NativeRuntime({ kernels: { 收: async () => ({ 收了: [], 没收掉: [{ 语言: "python", 原因: reason }] }) } as never })
  const events: AgentEvent[] = []
  rt.attach("s", e => void events.push(e))
  try {
    await rt.stop("s")
    expect(events).toContainEqual({ kind: "notice", sessionId: "s", text: `python 内核清理未完成：${reason}` })
    expect(error).toHaveBeenCalledWith(expect.stringContaining(reason))
  } finally { error.mockRestore() }
})
