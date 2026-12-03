import { afterEach, expect, it } from 'vitest'
import { mkdtempSync, writeFileSync, readFileSync, statSync, readdirSync, rmSync } from 'node:fs'
import { copyFile, chmod, rename, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { 换包, type 换包依赖 } from '../../src/update/换包.js'

const roots: string[] = []
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }) })
function fixture(fail?: 'copy' | 'chmod' | 'rename') {
  const root = mkdtempSync(join(tmpdir(), 'ecoai-appimage-')); roots.push(root)
  const app = join(root,'EcoAI.AppImage'), candidate = join(root,'new.AppImage')
  writeFileSync(app, 'original', {mode:0o700}); writeFileSync(candidate,'candidate',{mode:0o600})
  const events: string[] = [], seen: string[] = []
  const dependencies: 换包依赖 = {
    运行: async () => { throw Error('No executable may launch in this filesystem fixture') },
    拷贝: async (from,to) => {
      events.push('copy'); seen.push(to)
      await copyFile(from,to)
      if (fail === 'copy') { writeFileSync(to,'partial'); throw Error('copy failed') }
    },
    chmod: async (file,mode) => { events.push('chmod'); if (fail === 'chmod') throw Error('chmod failed'); await chmod(file,mode) },
    改名: async (from,to) => {
      events.push('rename')
      expect(dirname(from)).toBe(dirname(to))
      expect(readFileSync(app,'utf8')).toBe('original')
      expect(statSync(app).mode&0o777).toBe(0o700)
      expect(statSync(from).mode&0o777).toBe(0o755)
      if (fail === 'rename') throw Error('rename failed')
      await rename(from,to)
    },
    删: async file => { events.push('cleanup'); await rm(file,{force:true}) },
    找app: () => undefined, 读包版本: () => undefined,
  }
  const update = () => 换包({方式:'appimage',包路径:candidate,应用路径:app,期望版本:'2',当前版本:'1'},dependencies)
  return {root,app,candidate,events,seen,update}
}
it.each(['copy','chmod','rename'] as const)('AppImage %s 失败仍保留旧字节与执行模式，只清理自己的暂存', async fail => {
  const f=fixture(fail)
  await expect(f.update()).rejects.toThrow(`${fail} failed`)
  expect(readFileSync(f.app,'utf8')).toBe('original')
  expect(statSync(f.app).mode&0o777).toBe(0o700)
  expect(readFileSync(f.candidate,'utf8')).toBe('candidate')
  expect(readdirSync(f.root).sort()).toEqual(['EcoAI.AppImage','new.AppImage'])
})
it('AppImage 真正同目录rename前已完成复制与执行位，成功清理暂存', async () => {
  const f=fixture()
  await f.update()
  expect(f.events).toEqual(['copy','chmod','rename','cleanup'])
  expect(f.seen[0]).not.toBe(f.app)
  expect(readFileSync(f.app,'utf8')).toBe('candidate')
  expect(statSync(f.app).mode&0o777).toBe(0o755)
  expect(readdirSync(f.root).sort()).toEqual(['EcoAI.AppImage','new.AppImage'])
})
