import { EditorState } from '@codemirror/state'
import { describe, expect, it } from 'vitest'
import { codeLanguage } from '../../src/ui/code-editor-extensions.js'
import { suggestImports } from '../../src/ui/code-import-suggestions.js'

function proposed(text: string, language: 'python' | 'R') {
  const state = EditorState.create({
    doc: text,
    extensions: [codeLanguage(language), EditorState.lineSeparator.of(text.includes('\r\n') ? '\r\n' : '\n')],
  })
  const change = suggestImports(state, language)
  return change ? state.update({ changes: change }).state.sliceDoc() : undefined
}

describe('script import suggestions', () => {
  it('adds only unbound Python aliases after the shebang, encoding, docstring and future imports', () => {
    const header = ['#!/usr/bin/env python3', '# coding: utf-8', '("样方 " "调查")', 'from __future__ import (', '    annotations,', ')', '# np is already imported', ''].join('\r\n')
    const source = [
      'import numpy as np', 'values = np.array([1, 2])', 'result = pd.DataFrame({"value": values})',
      'plt.plot(values)', '# sns.histplot(values)', 'label = "sns.histplot(values)"', '',
    ].join('\r\n')
    expect(proposed(header + source, 'python')).toBe(header +
      'import pandas as pd\r\nimport matplotlib.pyplot as plt\r\n' + source)
  })

  it('respects imported aliases, local scopes, attribute names, keyword arguments and unpacking', () => {
    const text = [
      'from custom import pandas_like as pd',
      'def local(np):', '    return np.array([1])',
      '(_, plt) = items', 'render(sns=2, value=payload.sns)', 'pd.DataFrame(plt)', '',
    ].join('\n')
    expect(proposed(text, 'python')).toBeUndefined()
    expect(proposed(text + 'model = np.array([1])\n', 'python')).toBe('import numpy as np\n' + text + 'model = np.array([1])\n')
  })

  it('keeps a same-line future import ahead of the inserted code', () => {
    expect(proposed('from __future__ import annotations; pd.DataFrame()\n', 'python'))
      .toBe('from __future__ import annotations; import pandas as pd; pd.DataFrame()\n')
  })

  it('recognizes R attached packages, ignores qualified calls and raw strings, and preserves Roxygen placement', () => {
    const preamble = '#!/usr/bin/env Rscript\n# survey helper\n'
    const body = [
      "#' Render a survey summary.",
      "plot_survey <- function(data) {",
      '  base::library ( package = "dplyr", quietly = TRUE )',
      '  sf::st_read("data.geojson")',
      '  config$st_read()',
      '  result <- summarise(mutate(data, flag = TRUE))',
      '  ggplot(result, aes(flag))',
      '}',
      'note <- r"(st_read())"',
      'sf::st_read("another-file.geojson")',
      '',
    ].join('\n')
    expect(proposed(preamble + body, 'R')).toBe(preamble + 'library(ggplot2)\n' + body)
  })

  it('ignores argument names and deduplicates libraries with comments inside the call', () => {
    const text = 'x <- list(\n  ggplot = 1\n)\nggplot(x)\n'
    expect(proposed(text, 'R')).toBe('library(ggplot2)\n' + text)
    expect(proposed('library(\n  # already attached\n  "ggplot2"\n)\nggplot(x)\n', 'R')).toBeUndefined()
  })

  it('deduplicates R functions from the same package and honors deliberate local bindings', () => {
    expect(proposed('mutate <- function(x) x\nmutate(data)\nrequire(sf)\nst_read("a")\n', 'R')).toBeUndefined()
    const text = 'x <- ggplot(dat, aes(value))\ny <- summarise(mutate(dat))\nz <- st_read("data")\n'
    expect(proposed(text, 'R')).toBe('library(ggplot2)\nlibrary(dplyr)\nlibrary(sf)\n' + text)
  })
})
