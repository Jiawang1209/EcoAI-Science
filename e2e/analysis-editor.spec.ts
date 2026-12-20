import { test, expect, 在项目里开会话 } from "./fixtures.js"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { join, dirname } from "node:path"
import { applyLayout } from "../src/project/science-layout.js"

for (const language of ["python", "R"] as const) test.describe(language + " 分析步骤与 IDE 联动", () => {
  const interpreter = language === "R" ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
  const runner = language === "R" && interpreter ? join(dirname(interpreter), "Rscript") : interpreter
  const script = "analysis/scripts/compare." + (language === "R" ? "R" : "py")
  test.use({ dawnOptions: { reply: "## 结果解读\n本次脚本只输出了一个参数。\n## 主要结论\n尚无可供比较的观测。\n## 局限性\n缺少观测数据。", realKernels: true, toolCall: {
    toolName: "bash", args: { command: runner + " " + script }, once: true,
  } } })
  test("修改脚本后在右侧更新结果，保留原对话和输入框", async ({ dawn }) => {
    test.skip(!interpreter || !runner || !existsSync(runner), "需要 R 和 Python 解释器")
    const { page, workspace } = dawn
    applyLayout(workspace)
    const file = join(workspace, script)
    writeFileSync(file, "target = 1000\nprint(target)\n")
    await 在项目里开会话(page)
    expect((await page.evaluate(input => window.dawn!.invoke("setInterpreter", input), {language, path: interpreter!})).ok).toBe(true)
    const composer = page.locator("main.main textarea.composer-field")
    await composer.fill("运行比较脚本")
    await composer.press("Enter")
    const row = page.locator(".conversation-script").filter({ hasText: script.split("/").at(-1)! })
    await expect(row).toBeVisible({timeout:10000})
    await row.locator(".conversation-script-head").click()
    const pane = page.locator(".right-dock .code-editor-panel")
    const editor = pane.getByRole("textbox", { name: "脚本代码编辑器" })
    await editor.locator(".cm-line").first().click()
    await editor.press("Home")
    await editor.press("Shift+End")
    await page.keyboard.type("target = 675")
    await pane.getByRole("button", { name: "运行脚本", exact: true }).click()
    await expect(pane.locator(".ce-results")).toContainText("675", { timeout: 15000 })
    await expect(row.locator(".ce-summary")).toContainText("675")
    const reading = row.locator(".ce-reading")
    await expect(reading).toContainText("尚无可供比较的观测")
    await expect(reading.locator(".ce-byline")).toContainText("第 2 次执行")
    await expect(pane).not.toContainText("尚无可供比较的观测")
    expect(JSON.stringify(dawn.chatRequests.at(-1))).toContain("675")
    expect(JSON.stringify(dawn.chatRequests.at(-1))).not.toContain("target = 1000")
    await expect(page.locator(".turns-inner .cm-editor,.turns-inner .ce-results")).toHaveCount(0)
    await expect(composer).toBeInViewport()
    expect(readFileSync(file, "utf8").trim()).toBe("target = 675\nprint(target)")
    expect(existsSync(join(workspace, "results/reports/分析总报告.md"))).toBe(false)
  })
})
