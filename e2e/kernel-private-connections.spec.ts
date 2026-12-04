import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect, 在项目里开会话, 进坞 } from './fixtures.js'

for (const [language, executable] of [['python', process.env.ECOAI_TEST_KERNEL_PYTHON], ['R', process.env.ECOAI_TEST_KERNEL_R]] as const) {
  test.describe(`isolated ${language} kernel connections`, () => {
    test.skip(!executable, 'Needs an explicitly selected test interpreter')
    test.use({ dawnOptions: { realKernels: true } })
    test('executes two stateful cells, retains the exported Notebook and reaps the kernel on restart', async ({ dawn }, info) => {
      const root = join(dawn.dir, 'kernel-environment'); mkdirSync(root)
      const env: Record<string, string> = {}
      for (const name of ['IPYTHONDIR', 'JUPYTER_RUNTIME_DIR', 'JUPYTER_CONFIG_DIR', 'JUPYTER_DATA_DIR', 'XDG_CONFIG_HOME', 'XDG_CACHE_HOME', 'XDG_DATA_HOME', 'MPLCONFIGDIR', 'TMPDIR', 'R_LIBS_USER']) {
        env[name] = join(root, name); mkdirSync(env[name]!, { mode: 0o700 })
      }
      const empty = join(root, 'empty-profile'); writeFileSync(empty, '')
      for (const name of ['R_PROFILE', 'R_PROFILE_USER', 'R_ENVIRON', 'R_ENVIRON_USER', 'R_HISTFILE', 'PYTHONSTARTUP']) env[name] = empty
      await dawn.app.evaluate((_electron, env) => { Object.assign(process.env, env) }, env)
      await 在项目里开会话(dawn.page)
      const exported = await dawn.page.evaluate(async ({ language, executable }) => {
        const invoke = async (op: string, input: unknown): Promise<any> => {
          const result = await window.dawn!.invoke(op, input)
          if (!result.ok) throw new Error(`${op}: ${JSON.stringify(result.error)}`)
          return result.data
        }
        const interpreter = await invoke('setInterpreter', { language, path: executable })
        if (interpreter.problem) throw new Error(interpreter.problem)
        const [task] = await invoke('listTasks', {})
        const cells = language === 'R'
          ? ["x <- 41; cat('OWNED_DESKTOP_PID', Sys.getpid(), '\\n')", "x <- x + 1; cat('OWNED_DESKTOP_OK', x, '\\n')"]
          : ["import os; x = 41; print('OWNED_DESKTOP_PID', os.getpid(), flush=True)", "x += 1; print('OWNED_DESKTOP_OK', x, flush=True)"]
        for (const code of cells) await invoke('runInKernel', { sessionId: task.sessionId, language, code })
        return { sessionId: task.sessionId, notebook: await invoke('exportNotebook', { sessionId: task.sessionId, format: 'ipynb' }) }
      }, { language, executable: executable! })
      const notebook = JSON.parse(readFileSync(exported.notebook.path, 'utf8'))
      const text = notebook.cells.flatMap((cell: any) => cell.outputs ?? []).map((output: any) => Array.isArray(output.text) ? output.text.join('') : output.text ?? '').join('')
      expect(notebook.cells).toHaveLength(2); expect(text).toContain('OWNED_DESKTOP_OK 42')
      const kernelPid = Number(text.match(/OWNED_DESKTOP_PID\s+(\d+)/)![1]); expect(kernelPid).toBeGreaterThan(1)
      await 进坞(dawn.page, '笔记本')
      await expect(dawn.page.locator('.nb-cell')).toHaveCount(2)
      await expect(dawn.page.locator('.nb-cells')).toContainText('OWNED_DESKTOP_OK 42')
      await dawn.重开()
      await expect.poll(() => { try { process.kill(kernelPid, 0); return true } catch { return false } }).toBe(false)
      expect(existsSync(exported.notebook.path)).toBe(true)
      expect(JSON.parse(readFileSync(exported.notebook.path, 'utf8'))).toEqual(notebook)
      writeFileSync(info.outputPath('kernel-private-result.json'), JSON.stringify({ language, executable, kernelPid, cells: notebook.cells.length, reaped: true, exportedNotebookRetained: true }, null, 2))
    })
  })
}
