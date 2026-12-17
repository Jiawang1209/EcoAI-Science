import { expect, it } from 'vitest'
import { variableCommand, variableQuestion } from '../../src/ui/variable-actions.js'

it('quotes variable names as literal namespace keys in both kernels', () => {
  const row = { name: 'field "α"\nsecond line', type: 'data.frame' }
  expect(variableCommand(row, 'python', 'remove')).toBe('del globals()[' + JSON.stringify(row.name) + ']')
  expect(variableCommand(row, 'R', 'remove')).toContain('list=' + JSON.stringify(row.name) + ', envir=base::globalenv()')
  expect(variableCommand(row, 'R', 'summary')).not.toContain(row.name)
})

it('includes only the selected metadata and a bounded set of column names in a drafted request', () => {
  const request = variableQuestion({ name: '<samples>', type: 'DataFrame', dimensions: '2×24' }, 'python', 'code',
    Array.from({ length: 24 }, (_, i) => `field_${i}`))
  const metadata = JSON.parse(request.split('\n\n').at(-1)!)
  expect(metadata).toEqual({
    language: 'python', name: '<samples>', type: 'DataFrame', dimensions: '2×24',
    columns: Array.from({ length: 12 }, (_, i) => `field_${i}`),
  })
  expect(request).not.toContain('<samples>')
})

it('prepares export scripts with exclusive destination creation', () => {
  expect(variableCommand({ name: 'sample', type: 'DataFrame' }, 'python', 'export')).toContain('mode="x"')
  expect(variableCommand({ name: 'sample', type: 'ndarray' }, 'python', 'export')).toContain('allow_pickle=False')
  expect(variableCommand({ name: 'sample', type: 'data.frame' }, 'R', 'export')).toContain('file.link(temporary, destination)')
})

it('renders a Python Figure even when the notebook has no inline formatter', () => {
  const code = variableCommand({ name: 'figure', type: 'Figure' }, 'python', 'plot')
  expect(code).toContain('globals()["figure"].savefig(buffer, format="png")')
  expect(code).toContain('display.Image(data=buffer.getvalue())')
})
