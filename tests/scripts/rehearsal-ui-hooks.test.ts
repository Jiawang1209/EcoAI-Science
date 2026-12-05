import {expect,it} from 'vitest'
// @ts-expect-error current public JavaScript UI helper
import {configureRehearsalKey} from '../../scripts/rehearsal-ui.mjs'

function pageFixture(){
 const events:string[]=[]
 const wizard:any={waitFor:async({state}:any)=>events.push(state),locator:()=>({waitFor:async()=>events.push('saved')}),getByLabel:()=>({selectOption:async()=>{},fill:async()=>events.push('fill')}),getByRole:(_role:string,{name}:any)=>({click:async()=>events.push(String(name).includes('下一页')?'next':String(name).includes('保存')?'save':'finish')})}
 return{events,page:{locator:()=>wizard}}
}
it('runs persistence observation before Save and environment selection before finishing',async()=>{
 const{events,page}=pageFixture()
 await configureRehearsalKey(page,{key:'owned-control',beforeSave:async()=>{expect(events).toContain('fill');expect(events).not.toContain('save');events.push('observe')},setupEnvironment:async()=>{expect(events).toContain('saved');expect(events).not.toContain('finish');events.push('environment')}})
 expect(events).toEqual(expect.arrayContaining(['observe','environment']))
 expect(events.indexOf('observe')).toBeLessThan(events.indexOf('save'));expect(events.indexOf('environment')).toBeLessThan(events.indexOf('finish'))
})
it('does not save or finish when the key observation fails',async()=>{
 const{events,page}=pageFixture()
 await expect(configureRehearsalKey(page,{key:'owned-control',beforeSave:async()=>{throw Error('owned observation failure')}})).rejects.toThrow('owned observation failure')
 expect(events).not.toContain('save');expect(events).not.toContain('finish')
})
it('observes successful save while the key page remains mounted, before Next or finish',async()=>{
 const{events,page}=pageFixture()
 await configureRehearsalKey(page,{key:'owned-control',afterSave:async()=>{expect(events).toContain('saved');expect(events.filter(x=>x==='next')).toHaveLength(2);expect(events).not.toContain('finish');events.push('checked-recovery')}})
 expect(events).toContain('checked-recovery');expect(events.indexOf('checked-recovery')).toBeLessThan(events.lastIndexOf('next'))
})
it('does not advance the key page when recovery verification fails after save',async()=>{
 const{events,page}=pageFixture()
 await expect(configureRehearsalKey(page,{key:'owned-control',afterSave:async()=>{throw Error('owned recovery failure')}})).rejects.toThrow('owned recovery failure')
 expect(events.filter(x=>x==='next')).toHaveLength(2);expect(events).not.toContain('finish')
})
