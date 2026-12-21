/** Parse only the generated outer envelope, leaving user/source lookalikes inside intact. */
export function splitLinkedScriptPrompt(text: string): { instruction: string; context: string; label: string } | undefined {
  const ending = /\n\n<!-- dawn-linked-script-end:([A-Za-z0-9_-]{1,128}) -->$/.exec(text)
  if (!ending) return undefined
  const id = ending[1]!
  const prefix = `\n\n<!-- dawn-linked-script:${id}:`
  const from = text.indexOf(prefix)
  if (from < 0 || text.indexOf(prefix, from + prefix.length) !== -1) return undefined
  const labelFrom = from + prefix.length
  const labelTo = text.indexOf(' -->\n\n', labelFrom)
  if (labelTo < 0) return undefined
  const context = text.slice(labelTo + ' -->\n\n'.length, ending.index)
  if (!context.endsWith(`<!-- dawn-script-edit:${id} -->`)) return undefined
  try { return { instruction: text.slice(0, from), context, label: decodeURIComponent(text.slice(labelFrom, labelTo)) } }
  catch { return undefined }
}


const notebookHeader = /^(?:（更早的 \d+ 条已省略）\n\n)?\[用户(?:在 (?:Python|R) 内核里跑了|通过服务器独立 Python 进程运行脚本，未修改交互内核变量|已保存脚本)\]/

export function markNotebookContext(context: string): string {
  return notebookHeader.test(context) ? `<!-- dawn-notebook-context:${context.length} -->\n${context}` : context
}

/** The fixed-length envelope keeps text printed by a cell outside the user's request. */
export function withoutNotebookContext(text: string): string {
  const start = text.startsWith('[analysis_route_action] ') ? text.indexOf('\n') + 1 : 0
  const marker = /^<!-- dawn-notebook-context:(\d+) -->\n/.exec(text.slice(start))
  if (!marker) return text
  const from = start + marker[0].length
  const length = Number(marker[1])
  if (!Number.isSafeInteger(length) || !text.startsWith('\n\n', from + length) ||
      !notebookHeader.test(text.slice(from, from + length))) return text
  return text.slice(0, start) + text.slice(from + length + 2)
}
