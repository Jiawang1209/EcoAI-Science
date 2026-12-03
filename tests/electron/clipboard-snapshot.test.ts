import {expect,it} from 'vitest'
import {randomUUID} from 'node:crypto'
import {nativeClipboard} from '../../e2e/clipboard-state.js'

it.skipIf(process.platform!=='darwin')('preserves multiple pasteboard items, arbitrary formats and bytes without touching general clipboard',async()=>{
 const name='ecoai-clipboard-test-'+randomUUID(),snapshot=[
  [['public.utf8-plain-text',Buffer.from('中文 clipboard').toString('base64')],['com.ecoai.fixture.binary',Buffer.from([0,255,1,128]).toString('base64')]],
  [['public.html',Buffer.from('<b>second item</b>').toString('base64')],['com.ecoai.fixture.empty','']],
 ] as [string,string][][]
 try{
  await nativeClipboard({operation:'restore',name,items:snapshot})
  expect(await nativeClipboard({operation:'snapshot',name})).toEqual(snapshot)
  await nativeClipboard({operation:'validate',name,items:snapshot})
  await expect(nativeClipboard({operation:'validate',name,items:[[['fixture','invalid!']]]})).rejects.toThrow()
  expect(await nativeClipboard({operation:'snapshot',name})).toEqual(snapshot)
  await expect(nativeClipboard({operation:'restore',name,items:[[['fixture','not base64!']]]})).rejects.toThrow()
  expect(await nativeClipboard({operation:'snapshot',name})).toEqual(snapshot)
  await nativeClipboard({operation:'restore',name,items:[]})
  expect(await nativeClipboard({operation:'snapshot',name})).toEqual([])
 }finally{await nativeClipboard({operation:'release',name})}
})
