/** Read-only production-code probe: no SSH, kernel process, files or network are opened. */
import { KernelRuntime } from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/runtime/kernel.ts'
import { 对话内核 } from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/kernel/挂载.ts'

void (async () => {
  const id = 'deleted-native-session::python', owner = 'deleted-native-session', connectionId = 'server-a'
  const calls: string[] = []
  const channel: any = { probe: async () => Buffer.from(JSON.stringify({version:'3.12.0',executable:'/fake/python'})).toString('base64'), on: () => () => {}, onExit: () => {}, close: async () => {calls.push('close-channel')}, interrupt: () => {}, execute: () => 'fake-execute' }
  const connection = { hb_port: 1, shell_port: 2, iopub_port: 3, stdin_port: 4, control_port: 5, ip: '127.0.0.1', transport: 'tcp', signature_scheme: 'hmac-sha256', key: 'fake' }
  const executor = { exec: async () => {calls.push('check-process'); return { code: 0, stdout: 'DAWNALIVE=1\nDAWNFILE=1\n', stderr: '' }}, forwardOut: async () => {throw Error('must never be called')} }
  const rt = new KernelRuntime({ 远端: {
    起远端内核: async () => {calls.push('fake-launch'); return {pid:123,文件:'/tmp/dawn-audit-python-test.json',连接信息:connection}},
    停远端内核: async () => {calls.push('stop-remote')},
    五条隧道: async () => {calls.push('rebuild-five-tunnels'); return { 本地: connection, 关: async () => {} }},
    attach: async () => {calls.push('reattach-channel'); return channel},
    开心跳口: async () => ({ping:async()=>true,关:()=>{}}),
  } as any })
  const mounted = new 对话内核({ runtime: rt, workspaceOf: () => '/fake/workspace', sessionDirOf: () => '/fake/session', interpreterOf: () => '/fake/python', remoteOf:()=>({executor,cwd:'/fake/workspace',connectionId,label:'Fake server'}) })
  await mounted.拿(owner, 'python')
  console.log('after public start, mounted kernels:', mounted.列(owner))
  await rt.连接断了(connectionId)
  console.log('after SSH drop, protected:', rt.等着接回的文件(connectionId))
  console.log('cleanup reported:', await mounted.收(owner))
  console.log('mounted kernels after owner cleanup:', mounted.列(owner))
  console.log('after owner cleanup, still protected:', rt.等着接回的文件(connectionId))
  await rt.接回远端(connectionId)
  console.log('attach calls after reconnect:', calls.filter(call=>call==='reattach-channel').length)
  console.log('mounted kernels after reconnect:', mounted.列(owner))
  console.log('fake side effects:', calls)
  await rt.stop(id) // Clean up the orphaned fake lifecycle and heartbeat timer.
})().catch(error => { console.error(error); process.exitCode = 1 })
