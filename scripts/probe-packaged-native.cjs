// Runs under the packaged Electron's Node runtime, resolving dependencies only from the package.
const { createRequire } = require('node:module')
const { realpathSync, statSync } = require('node:fs')
const { join, resolve, sep } = require('node:path')
try {
  if (!process.argv[2]) throw new Error('需要包内应用目录')
  const root = realpathSync(resolve(process.argv[2]))
  if (!statSync(join(root, 'package.json')).isFile()) throw new Error('包内 package.json 缺失')
  const req = createRequire(join(root, 'package.json'))
  const load = id => {
    const path = realpathSync(req.resolve(id))
    if (!path.startsWith(join(root, 'node_modules') + sep)) throw new Error(`包内缺少 ${id}，拒绝借用外部模块：${path}`)
    return req(id)
  }
  const zmq = load('zeromq')
  const request = new zmq.Request()
  request.close()
  const dealer = load('zeromq/v5-compat').socket('dealer')
  dealer.close()
  if (typeof load('enchannel-zmq-backend').createMainChannel !== 'function') throw new Error('enchannel createMainChannel 导出缺失')
  console.log(`[packaged-native] ZeroMQ Request + v5 dealer 初始化/关闭、enchannel 加载通过；Electron ${process.versions.electron ?? 'none'}，Node ${process.versions.node}，N-API ${process.versions.napi}`)
} catch (error) {
  console.error(`[packaged-native] ${error instanceof Error ? error.stack : String(error)}`)
  process.exitCode = 1
}
