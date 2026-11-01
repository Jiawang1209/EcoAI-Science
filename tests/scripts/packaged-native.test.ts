import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { spawnSync } from "node:child_process"
import { expect, it } from "vitest"
it("包根缺失或包内缺模块时不能借用仓库祖先 node_modules 判绿", () => {
  const dir = mkdtempSync(join(resolve('.'), '.native-probe-'))
  try {
    writeFileSync(join(dir, 'package.json'), '{}')
    const script = resolve('scripts/probe-packaged-native.cjs')
    const result = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' })
    expect(result.status, result.stdout).toBe(1)
    expect(result.stderr).toMatch(/包内/)
    expect(spawnSync(process.execPath, [script, join(dir, 'missing')]).status).toBe(1)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
it.each([true, false])("包内原生探针实际构造/关闭两套 socket 并核对 enchannel 导出，valid=%s", valid => {
  const dir = mkdtempSync(join(tmpdir(), "ecoai-native-probe-"))
  try {
    writeFileSync(join(dir, "package.json"), "{}")
    const zmq = join(dir, "node_modules/zeromq"), en = join(dir, "node_modules/enchannel-zmq-backend")
    mkdirSync(zmq, { recursive: true }); mkdirSync(en, { recursive: true })
    const log = join(dir, "sockets.txt")
    const close = `require('node:fs').appendFileSync(${JSON.stringify(log)}, 'closed\\n')`
    writeFileSync(join(zmq, "index.js"), `exports.Request = class { close() { ${close} } }`)
    writeFileSync(join(zmq, "v5-compat.js"), `exports.socket = () => ({ close() { ${close} } })`)
    writeFileSync(join(en, "index.js"), valid ? "exports.createMainChannel = () => {}" : "exports.unexpected = true")
    const result = spawnSync(process.execPath, [resolve("scripts/probe-packaged-native.cjs"), dir], { encoding: "utf8" })
    expect(readFileSync(log, "utf8")).toBe("closed\nclosed\n")
    expect(result.status, result.stderr).toBe(valid ? 0 : 1)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
