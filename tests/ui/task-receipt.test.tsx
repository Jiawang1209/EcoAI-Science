import {afterEach,expect,it} from 'vitest'
import {act,cleanup,render,screen} from '@testing-library/react'
import {TaskReceiptView} from '../../src/ui/task-receipt.js'
import {setLang} from '../../src/ui/i18n/index.js'
afterEach(()=>{cleanup();setLang('zh')})
it('shows host checks, exact historical versions and truthful limits in both languages',()=>{
 setLang('zh')
 const receipt={version:1 as const,state:'accepted' as const,summary:'host file checks passed',deliverables:[{stepId:'task',path:'out.csv',state:'exists' as const}],versions:{version:1 as const,inputs:[],outputs:[{path:'out.csv',sha256:'a'.repeat(64),bytes:12}]},acceptance:{version:1 as const,ruleVersion:1 as const,specHash:'b'.repeat(64),state:'passed' as const,numericChecked:true,files:[],checks:[{id:'metric:mean',state:'passed' as const,expected:'2 kg',actual:'2 kg'}]}}
 render(<TaskReceiptView receipt={receipt}/>)
 expect(screen.getByText('宿主验收通过')).toBeTruthy();expect(screen.getAllByText('out.csv')).toHaveLength(2)
 expect(screen.getByText('a'.repeat(64))).toBeTruthy();expect(screen.getByText(/2 kg/)).toBeTruthy()
 expect(screen.getByText(/历史结算/)).toBeTruthy()
 act(()=>setLang('en'))
 expect(screen.getByText('Host acceptance passed')).toBeTruthy();expect(screen.getByText(/Historical settlement/)).toBeTruthy()
})
it('distinguishes blocked, invalid and missing acceptance without claiming scientific validation',()=>{
 setLang('zh')
 const view=render(<TaskReceiptView receipt={{version:1,state:'blocked',summary:'needs input',reason:'unit missing',deliverables:[]}}/>)
 expect(screen.getByText('宿主验收阻塞')).toBeTruthy();expect(screen.getByText('unit missing')).toBeTruthy()
 expect(screen.getByText('未执行宿主科学检查')).toBeTruthy()
 view.rerender(<TaskReceiptView receipt={{version:1,state:'invalid',summary:'bad result',deliverables:[]}}/>)
 expect(screen.getByText('回执无效')).toBeTruthy()
 view.rerender(<TaskReceiptView/>)
 expect(screen.getByText('尚无宿主验收回执')).toBeTruthy();expect(screen.queryByText('宿主验收通过')).toBeNull()
})
