/**
 * 在 DAWN 里直接打开 csv，看见一张表（2026-08-14）。
 *
 * **这条就是这批改动的全部意义。** 作者的原话：*「我直接在 DAWN 里面打开 csv
 * 不行吗？」*——在此之前不行：`.csv` 落在 `text` 那一支上（`text/csv` 也是 `text/`），
 * 屏幕上是一坨逗号原文。
 *
 * 解析那一层有 22 条单元用例，**而它们全绿的同时这一屏可以什么都没变**——
 * 分支加在了 `text` 后面、界面没认这一支、协议把它拒了，任何一处断了都是这个结果。
 */
import { createHash } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { test, expect, 在项目里开会话, 进坞 } from "./fixtures.js"

/** 一份**带引号里的逗号**的样本：那正是「看起来正常、其实错位」的那种数据 */
const 样本 = [
  "city,population,updated",
  '北京,21540000,2026-01-01',
  '"上海, 中国",24870000,2026-01-02',
  "广州,,2026-01-03",
].join("\n")

test("点开一个 csv → 出现一张表，而不是一坨逗号", async ({ dawn }) => {
  const { page, workspace } = dawn
  mkdirSync(join(workspace, "data/raw"), { recursive: true })
  writeFileSync(join(workspace, "data/raw/cities.csv"), 样本, "utf8")

  await expect(page.locator(".app-shell")).toBeVisible()
  await 在项目里开会话(page)
  await 进坞(page, "文件")

  // 展开到那个文件并点开
  await page.getByText("data", { exact: true }).click()
  await page.getByText("raw", { exact: true }).click()
  await page.getByText("cities.csv", { exact: true }).click()

  const 表 = page.locator(".table-preview")
  await expect(表, "打开 csv 没有出现表格——多半还在走 text 那一支").toBeVisible()

  // **摘要在最上面**：人的第一个问题是「多大、有哪些列」
  await expect(表.locator(".table-summary")).toContainText("3 行 × 3 列")

  // 列名与推断出来的类型
  await expect(表.getByText("population")).toBeVisible()
  await expect(表.locator(".col-type").first()).toContainText("推断")

  /**
   * **引号里的逗号没有被切开。**
   * 切开的话这一行会错位成四格，而屏幕上看起来仍然是一张正常的表——
   * 这类错不报任何异常，只会让人读到错的数。
   */
  await expect(表.getByText("上海, 中国")).toBeVisible()

  // 缺失要标出来：广州那行的 population 是空的
  await expect(表.locator(".col-missing")).toContainText("缺 1")
})

test("**原文不再当作表格的替代品** —— 打开 csv 不该看到一坨逗号", async ({ dawn }) => {
  const { page, workspace } = dawn
  writeFileSync(join(workspace, "x.csv"), 样本, "utf8")

  await expect(page.locator(".app-shell")).toBeVisible()
  await 在项目里开会话(page)
  await 进坞(page, "文件")
  await page.getByText("x.csv", { exact: true }).click()

  await expect(page.locator(".table-preview")).toBeVisible()
  // 走 text 那一支的话，这里会是一个 <pre> 装着原文
  await expect(page.locator(".preview-text")).toHaveCount(0)
})

test("large multiline CSV preserves one quoted record and the following row in the actual preview", async ({ dawn }, info) => {
  const { page, workspace } = dawn
  const note = ['第一行：他说"你好"', "", ...Array.from({ length: 4000 }, (_, i) => `line-${i},${"x".repeat(64)}`), "最后一行，仍在同一字段"].join("\n")
  const source = `id,note\r\nA,"${note.replaceAll('"', '""').replaceAll("\n", "\r\n")}"\r\nB,tail\r\n`
  const file = join(workspace, "large-multiline.csv")
  const hash = (value: string | Buffer) => createHash("sha256").update(value).digest("hex")
  writeFileSync(file, source, "utf8")
  await 在项目里开会话(page)
  await 进坞(page, "文件")
  await page.getByText("large-multiline.csv", { exact: true }).click()
  const table = page.locator(".table-preview")
  await expect(table).toBeVisible()
  await expect(table.locator(".table-summary")).toContainText("2 行 × 2 列")
  const rows = table.locator("tbody tr")
  await expect(rows).toHaveCount(2)
  await expect(rows.first().locator("td").first()).toHaveText("A")
  const actualNote = await rows.first().locator("td").nth(1).textContent()
  expect(hash(actualNote ?? "")).toBe(hash(note))
  await table.locator(".table-summary").scrollIntoViewIfNeeded()
  await page.screenshot({ path: info.outputPath("multiline-table-start.png") })
  await rows.nth(1).scrollIntoViewIfNeeded()
  await expect(rows.nth(1)).toBeVisible()
  await expect(rows.nth(1).locator("td").last()).toHaveText("tail")
  expect(hash(readFileSync(file))).toBe(hash(source))
  writeFileSync(info.outputPath("multiline-preview-evidence.json"), JSON.stringify({ conditions: "private synthetic CSV, actual Electron preview; no kernel or inference", sourceBytes: Buffer.byteLength(source), physicalNoteLines: note.split("\n").length, logicalRows: 2, noteSha256: hash(note), actualNoteSha256: hash(actualNote ?? ""), sourceUnchanged: true }, null, 2))
  await page.screenshot({ path: info.outputPath("multiline-table-end.png") })
})
