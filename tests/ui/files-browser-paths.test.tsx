import {fireEvent,render,screen} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import {FilesView,type Listing} from '../../src/ui/files.js'

it('uses the returned directory identity for children of a project symlink that points outside',async()=>{
 const onSelect=vi.fn(),loadDir=vi.fn(async(path:string):Promise<Listing>=>({
  path:path==='/project/linked'?'/outside':path,ignored:0,omitted:0,
  entries:path==='/project'?[{name:'linked',kind:'dir',modifiedAt:'2026-12-03T00:00:00Z'}]:[{name:'report.md',kind:'file',size:1,modifiedAt:'2026-12-03T00:00:00Z'}],
 }))
 render(<FilesView 初始根="/project" loadDir={loadDir} selected={undefined} content={undefined} onSelect={onSelect}/>)
 fireEvent.click(await screen.findByRole('button',{name:'linked',exact:true}))
 fireEvent.click(await screen.findByRole('button',{name:/^report\.md/}))
 expect(loadDir).toHaveBeenCalledWith('/project/linked')
 expect(onSelect).toHaveBeenCalledExactlyOnceWith('/outside/report.md')
})
