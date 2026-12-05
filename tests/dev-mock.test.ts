import { describe, expect, it } from "vitest"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { spawnSync } from "node:child_process"

// Run the public script and real fake servers, intercepting only native app launch:
// the regression must be safe even against the old, non-isolated entry point.
function capture(overrides: Record<string, string> = {}) {
  const root = mkdtempSync(join(tmpdir(), "ecoai-mock-contract-"))
  try {
    const preload = join(root, "capture.cjs"), output = join(root, "launch.json")
    writeFileSync(preload, `
const cp=require('node:child_process'),{EventEmitter}=require('node:events');
cp.spawn=(command,args,options)=>{
  require('node:fs').writeFileSync(${JSON.stringify(output)},JSON.stringify({command,args,env:options.env}));
  const child=new EventEmitter();child.kill=()=>{};
  process.nextTick(()=>child.emit('exit',0));return child;
};
require('node:module').syncBuiltinESMExports();
`)
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
      !/^(DAWN_|ECOAI_)/i.test(key) && !/(api[_-]?key|token|secret|password|credential)/i.test(key)))
    const child = spawnSync(process.execPath, ["--require", preload, "scripts/dev-mock.mjs"], {
      cwd: resolve(import.meta.dirname, ".."), encoding: "utf8", timeout: 15_000,
      env: { ...env, TMPDIR: root, DAWN_FAKE_SSH_PYTHON: "", DAWN_FAKE_SSH_R: "",
        DAWN_CREDENTIAL_SOURCE: join(root, "forbidden-credentials.json"),
        DAWN_DEV_SERVER: "http://127.0.0.1:1", DAWN_DEFAULT_WORKSPACE: join(root, "forbidden-workspace"),
        ECOAI_ELECTRON_EXIT_DIAGNOSTICS_DIR: join(root, "forbidden-diagnostics"),
        OPENAI_API_KEY: "synthetic-parent-canary", CUSTOM_PASSWORD: "synthetic-parent-canary",
        ...overrides },
    })
    expect(child.error, child.stderr).toBeUndefined()
    expect(child.status, child.stderr).toBe(0)
    return JSON.parse(readFileSync(output, "utf8")) as { command: string; args: string[]; env: Record<string, string> }
  } finally { rmSync(root, { recursive: true, force: true }) }
}

describe("public mock demo isolation", () => {
  it("launches with a private profile and resource directories, excluding inherited credentials", () => {
    const launch = capture(), env = launch.env
    const root = resolve(env.DAWN_CONFIG!, "..")
    expect(launch.command).toBe("npx")
    expect(launch.args).toContain(`--user-data-dir=${join(root, "electron-user-data")}`)
    if (process.platform === "darwin") expect(launch.args).toContain("--use-mock-keychain")
    for (const [key, name] of Object.entries({ DAWN_DEFAULT_WORKSPACE: "workspace", DAWN_CLI_HOME: "cli-home",
      DAWN_SKILLS_DIR: "skills", DAWN_MEMORIES_DIR: "memories", DAWN_AGENTS_DIR: "agents",
      DAWN_SCRATCH_ROOT: "scratch", DAWN_DOWNLOADS: "downloads", ECOAI_ELECTRON_EXIT_DIAGNOSTICS_DIR: "exit-diagnostics" })) {
      expect(env[key], key).toBe(join(root, name))
    }
    expect(env.DAWN_CREDENTIAL_SOURCE).toBeFalsy()
    expect(env.DAWN_DEV_SERVER).toBeFalsy()
    expect(env.OPENAI_API_KEY).toBeUndefined()
    expect(env.CUSTOM_PASSWORD).toBeUndefined()
    expect(env.DAWN_FAKE_SSH).toBe("1")
    expect(env.DAWN_FAKE_NOTIFY).toBe("1")
    expect(env.DAWN_UPDATE_FEED).toMatch(/^http:\/\/127\.0\.0\.1:/)
  })

  it("keeps documented explicit mock controls without inheriting arbitrary application flags", () => {
    const { env } = capture({ DAWN_FAKE_SSH: "0", DAWN_FAKE_NOTIFY: "0", DAWN_UPDATE_FEED: "",
      DAWN_COMPACT_KEEP_RECENT_TOKENS: "", DAWN_HIDE_WINDOW: "1", DAWN_UNRELATED_FLAG: "canary",
      DAWN_FAKE_SSH_PYTHON: "/fixture/python", DAWN_FAKE_SSH_R: "/fixture/R" })
    expect(env.DAWN_FAKE_SSH).toBe("0")
    expect(env.DAWN_FAKE_NOTIFY).toBe("0")
    expect(env.DAWN_UPDATE_FEED).toBe("")
    expect(env.DAWN_COMPACT_KEEP_RECENT_TOKENS).toBe("")
    expect(env.DAWN_HIDE_WINDOW).toBe("1")
    expect(env.DAWN_FAKE_SSH_PYTHON).toBe("/fixture/python")
    expect(env.DAWN_FAKE_SSH_R).toBe("/fixture/R")
    expect(env.DAWN_UNRELATED_FLAG).toBeUndefined()
  })
})
