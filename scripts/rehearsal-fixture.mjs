import { createServer, request } from 'node:http'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
import { startMockInferenceServer } from './mock-inference-server.mjs'

/** Preserve primary and nested cleanup errors without publishing a rehearsal credential. */
export function serializeRehearsalError(error, secret) {
  const text = value => secret ? String(value).replaceAll(secret, '[rehearsal-key]') : String(value)
  return { name: text(error?.name ?? 'Error'), message: text(error?.message ?? error),
    ...(error?.stack ? { stack: text(error.stack) } : {}),
    ...(error instanceof AggregateError ? { errors: error.errors.map(item => serializeRehearsalError(item, secret)) } : {}),
  }
}

/** The same model implementation as dev:mock/e2e, with a credential-only transport gate. */
export async function startRehearsalModel(receipt, key, options = {}) {
  let closed = false
  const model = await startMockInferenceServer(options)
  const guard = createServer((req, res) => {
    const allowed = req.headers.authorization === `Bearer ${key}`
    receipt.authorization.push({ stage: receipt.stage, allowed })
    const upstream = allowed ? request(new URL(req.url, model.url), { method: req.method, headers: req.headers }, response => {
      res.writeHead(response.statusCode ?? 502, response.headers); response.pipe(res)
    }) : undefined
    if (!upstream) { res.writeHead(401, { 'content-type': 'application/json' }).end(JSON.stringify({ error: { message: 'Owned rehearsal credential required' } })); return }
    upstream.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end() })
    req.on('aborted', () => upstream.destroy()); res.on('close', () => upstream.destroy()); req.pipe(upstream)
  })
  try { await new Promise((resolve, reject) => { guard.once('error', reject); guard.listen(0, '127.0.0.1', resolve) }) }
  catch (error) {
    try { await model.close() } catch (cleanup) { throw new AggregateError([error, cleanup], 'Model startup and cleanup failed') }
    throw error
  }
  return {
    model, guard, url: `http://127.0.0.1:${guard.address().port}/v1`,
    snapshot() {
      const records = (rows, kind) => rows.map(row => ({ kind, url: row.url, model: row.body.model,
        lastUser: row.body.messages?.findLast(message => message.role === 'user')?.content,
        bodySha256: createHash('sha256').update(JSON.stringify(row.body)).digest('hex'),
      }))
      return { drained: closed, chatAndAuxRequests: model.requests.length, keyChecks: model.keyChecks.length, titleRequests: model.titleRequests.length,
        authorized: receipt.authorization.filter(row => row.allowed).length, rejected: receipt.authorization.filter(row => !row.allowed).length,
        requests: [...records(model.requests, 'chat-or-aux'), ...records(model.keyChecks, 'key-check'), ...records(model.titleRequests, 'title')],
      }
    },
    async close() {
      const errors = []
      try { await new Promise((resolve, reject) => { guard.close(error => error ? reject(error) : resolve()); guard.closeAllConnections() }) } catch (error) { errors.push(error) }
      try { await model.close() } catch (error) { errors.push(error) }
      if (errors.length) throw new AggregateError(errors, 'Rehearsal model cleanup failed')
      closed = true
    },
  }
}

export function rehearsalEnvironment({ root, profile, models, workspace, feedUrl, fakeInstall = false }) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('DAWN_') && !name.startsWith('ECOAI_') && !/API_KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL|ELECTRON_RUN_AS_NODE|NODE_OPTIONS/i.test(name)))
  const empty = join(root, 'empty-profile'), temp = join(root, 'tmp')
  writeFileSync(empty, ''); mkdirSync(temp, { recursive: true })
  return Object.assign(env, {
    TMPDIR: temp, TMP: temp, TEMP: temp, ZDOTDIR: root, BASH_ENV: empty,
    R_PROFILE_USER: empty, R_ENVIRON_USER: empty, PYTHONSTARTUP: empty, IPYTHONDIR: join(root, 'ipython'), JUPYTER_CONFIG_DIR: join(root, 'jupyter'),
    XDG_CONFIG_HOME: join(root, 'xdg-config'), XDG_CACHE_HOME: join(root, 'xdg-cache'), XDG_DATA_HOME: join(root, 'xdg-data'),
    DAWN_DEV_SERVER: '', DAWN_CONFIG: join(profile, 'providers.yaml'), DAWN_DB: join(profile, 'dawn.db'), DAWN_MODELS_JSON: models,
    DAWN_CREDENTIAL_SOURCE: '', DAWN_SKIP_CREDENTIAL_GATE: '', DAWN_HIDE_WINDOW: '1', DAWN_NO_EXTERNAL: '1', DAWN_FAKE_NOTIFY: '1',
    DAWN_UPDATE_FEED: feedUrl, DAWN_FAKE_UPDATE_INSTALL: fakeInstall ? '1' : '', DAWN_DEFAULT_WORKSPACE: workspace,
    DAWN_SKILLS_DIR: join(profile, 'skills'), DAWN_MEMORIES_DIR: join(profile, 'memories'), DAWN_AGENTS_DIR: join(profile, 'agents'),
    DAWN_CLI_HOME: join(profile, 'cli'), DAWN_DOWNLOADS: join(profile, 'downloads'), DAWN_SCRATCH_ROOT: join(profile, 'scratch'),
    ECOAI_ELECTRON_EXIT_DIAGNOSTICS_DIR: join(profile, 'exit-diagnostics'), DAWN_ELECTRON_EXIT_DIAGNOSTICS_DIR: join(profile, 'exit-diagnostics'),
  })
}
