import { test, expect, 在项目里开会话 } from "./fixtures.js"
import { applyLayout } from "../src/project/science-layout.js"
import { replaceEditorSource } from "./code-editor-helpers.js"

for (const language of ["python", "R"] as const) test.describe(language + " 本机脚本", () => {
  const path = language === "R" ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
  const name = "manual." + (language === "R" ? "R" : "py")
  test.use({ dawnOptions: { realKernels: true, reply: "```" + language.toLowerCase() + "\nprint(237)\n```\n## 结果解读\n脚本打印了一个常数。\n## 主要结论\n没有比较组。\n## 局限性\n未包含样本。" } })
  test("手动运行的脚本在原位置更新，保留每次执行的复现入口", async ({dawn}) => {
    test.skip(!path, "需要本机 Python/R 内核")
    const {page} = dawn
    applyLayout(dawn.workspace)
    await 在项目里开会话(page)
    expect((await page.evaluate(input => window.dawn!.invoke("setInterpreter", input), {language, path: path!})).ok).toBe(true)
    const chat = page.locator(".conversation .composer textarea")
    await chat.fill("给一个代码示例")
    await chat.press("Enter")
    await page.getByRole("button", {name: "在旁边编辑", exact: true}).click()
    const pane = page.locator(".right-dock .code-editor-panel")
    await pane.getByRole("textbox", {name:"脚本保存路径"}).fill("analysis/scripts/" + name)
    await pane.getByRole("button", {name:"保存脚本", exact:true}).click()
    const run = pane.getByRole("button", {name:"运行脚本", exact:true})
    await run.click()
    const row = page.locator(".conversation-script").filter({hasText:name})
    await expect(page.locator(".conversation .kout-text").last()).toContainText("237", {timeout:15000})
    await expect(row.locator(".conversation-script-head + .ce-summary")).toContainText("237", {timeout:6000})
    const editor = pane.getByRole("textbox", {name:"脚本代码编辑器"})
    await replaceEditorSource(editor, "print(913)")
    await run.click()
    await expect(row.locator(".conversation-script-head + .ce-summary")).toContainText("913", {timeout:10000})
    await expect(row).toHaveCount(1)
    await expect(page.getByRole("button", {name:"查看本次运行的代码",exact:true})).toHaveCount(2)
    await pane.getByRole("button", {name:"收起代码编辑区",exact:true}).click()
    await row.locator(".conversation-script-head").click()
    await expect(editor).toContainText("913")
  })
})
