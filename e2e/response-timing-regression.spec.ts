import { test, expect, 在项目里开会话 } from './fixtures.js'

test('a completed host timing receipt does not leave the sidebar session running',async({dawn})=>{
 const {page}=dawn;await 在项目里开会话(page)
 await page.locator('main.main .composer textarea').fill('TIMING_END_SIDEBAR_CHECK')
 await page.getByRole('button',{name:'发送',exact:true}).click()
 await expect(page.locator('.response-process-clock').last()).toContainText('总用时')
 const row=page.locator('.sess-item.current').first()
 await expect(row).toBeVisible()
 expect(await row.getAttribute('data-running')).not.toBe('1')
 await expect(page.getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
})
