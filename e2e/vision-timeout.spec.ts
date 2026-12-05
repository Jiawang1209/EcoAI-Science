import {test,expect,开一段临时会话} from './fixtures.js'
import {createServer} from 'node:http'

test.use({dawnOptions:{modelsWithoutImages:true}})

test('a real 60-second vision body deadline reports the failure and sends the original conversation message',async({dawn},info)=>{
  // This case intentionally waits the production 60s deadline; allow fixture startup and the final model response too.
  test.setTimeout(90_000)
  let startedAt=0,closed=false,requestBody=''
  const server=createServer((req,res)=>{
    startedAt=Date.now();req.on('data',chunk=>{requestBody+=String(chunk)})
    res.writeHead(200,{'Content-Type':'application/json'});res.flushHeaders();res.write('{"choices":')
    res.on('close',()=>{closed=true})
  })
  try{
    await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve))
    const address=server.address();if(!address||typeof address==='string')throw Error('missing owned server port')
    const {page,requests}=dawn
    const saved=await page.evaluate(async baseUrl=>window.dawn!.invoke('saveVision',{enabled:true,baseUrl,model:'stalled-body-fixture',secret:'fixture-vision-key'}),`http://127.0.0.1:${address.port}/v1`)
    expect(saved.ok).toBe(true)
    await 开一段临时会话(page)
    await page.evaluate(()=>{
      const data=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0))
      const transfer=new DataTransfer();transfer.items.add(new File([data],'timeout-fixture.png',{type:'image/png'}))
      document.querySelector('.composer-field')!.dispatchEvent(new ClipboardEvent('paste',{clipboardData:transfer,bubbles:true}))
    })
    await expect(page.locator('.attached-one')).toHaveCount(1)
    await page.getByPlaceholder(/输入问题/).fill('VISION_TIMEOUT_ORIGINAL 请解读图片')
    await page.getByRole('button',{name:'发送',exact:true}).click()
    await expect.poll(()=>startedAt).toBeGreaterThan(0)
    await expect(page.locator('.turns').getByText(/视觉转述失败.*60s 没回话/)).toBeVisible({timeout:70_000})
    const elapsed=Date.now()-startedAt
    expect(elapsed).toBeGreaterThanOrEqual(59_000)
    await expect.poll(()=>closed).toBe(true)
    expect(requestBody).toContain('image_url')
    await expect(page.locator('.turns').getByText(/假模型已应答/).last()).toBeVisible()
    expect(JSON.stringify(requests)).toContain('VISION_TIMEOUT_ORIGINAL')
    await expect(page.getByRole('button',{name:'发送',exact:true})).toBeVisible()
    await page.screenshot({path:info.outputPath('vision-timeout-fallback.png')})
    info.annotations.push({type:'deadline-evidence',description:JSON.stringify({elapsedMs:elapsed,bodyCancelled:closed,originalMessageSent:true})})
  }finally{
    server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()))
  }
})
