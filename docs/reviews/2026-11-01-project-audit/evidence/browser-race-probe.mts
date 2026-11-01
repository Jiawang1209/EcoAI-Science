import { chromium } from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/node_modules/playwright-core/index.mjs'
import { 开标签, 关浏览器, 列标签 } from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/tools/browser/session.ts'
const original = chromium.launch
const spawned: any[] = []
const resolvers: ((browser: any) => void)[] = []
chromium.launch = async () => {
  const item = { id: spawned.length + 1, closed: false, isConnected: () => !item.closed,
    newPage: async () => ({on: () => {}, url: () => 'about:blank', isClosed: () => item.closed}),
    close: async () => {item.closed = true} }
  spawned.push(item)
  return new Promise(resolve => resolvers.push(() => resolve(item)))
}
try {
  const pending = [开标签(undefined, 'session-a'), 开标签(undefined, 'session-b')]
  for (let attempt=0;attempt<20 && resolvers.length<2;attempt++) await new Promise(r=>setTimeout(r,10))
  for (const resolve of resolvers) resolve(null)
  await Promise.all(pending)
  console.log('simultaneous first requests launched:', spawned.length)
  console.log('registered tabs:', 列标签().length)
  await 关浏览器()
  console.log('browser closed flags:', spawned.map(b => ({id:b.id, closed:b.closed})))
  console.log('registered tabs after close:', 列标签().length)
} finally { chromium.launch = original; for (const browser of spawned) await browser.close() }
