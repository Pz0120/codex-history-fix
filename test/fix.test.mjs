import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import test from "node:test"
import {
  applyFix,
  getSectionValue,
  getTopValue,
  inferGateway,
  inspectConfig,
  listBackups,
  revertLatest,
} from "../lib/fix.mjs"
import { CodexHistoryFixTools } from "../index.mjs"

function fixture() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "magpie-codex-fix-"))
  const config = `model_provider = "magpie"
model = "codearts/test"
openai_base_url = "http://127.0.0.1:4567/backend-api/codex"

[model_providers.magpie]
base_url = "http://127.0.0.1:4567/v1"

[mcp_servers.magpie]
url = "http://127.0.0.1:4567/mcp"
startup_timeout_sec = 50

[mcp_servers.playwright]
command = "npx"
args = ["-y", "@playwright/mcp@latest"]
`
  const file = path.join(home, "config.toml")
  fs.writeFileSync(file, config)
  return { home, file, config }
}

test("parses top-level and section values", () => {
  const { config } = fixture()
  assert.equal(getTopValue(config, "model_provider"), "magpie")
  assert.equal(getSectionValue(config, "mcp_servers.magpie", "startup_timeout_sec"), 50)
})

test("infers the local gateway and its chatgpt base", () => {
  const { config } = fixture()
  assert.deepEqual(inferGateway(config), {
    origin: "http://127.0.0.1:4567",
    chatgptBaseUrl: "http://127.0.0.1:4567/backend-api/",
    source: "http://127.0.0.1:4567/backend-api/codex",
  })
})

test("inspects, applies and is idempotent", () => {
  const { home, config } = fixture()
  const before = inspectConfig({ codexHome: home })
  assert.equal(before.applicable, true)
  assert.equal(before.needsFix, true)
  assert.ok(before.issues.some((issue) => issue.key === "chatgpt_base_url"))

  const applied = applyFix({ codexHome: home })
  assert.equal(applied.applied, true)
  assert.equal(applied.needsFix, false)
  const text = fs.readFileSync(path.join(home, "config.toml"), "utf8")
  assert.equal(getTopValue(text, "chatgpt_base_url"), "http://127.0.0.1:4567/backend-api/")
  assert.equal(getSectionValue(text, "features", "apps"), false)
  assert.equal(getSectionValue(text, "features", "remote_plugin"), false)
  assert.equal(getSectionValue(text, "mcp_servers.magpie", "startup_timeout_sec"), 15)
  assert.equal(getSectionValue(text, "mcp_servers.playwright", "startup_timeout_sec"), 15)
  assert.equal(listBackups({ codexHome: home }).length, 1)
  assert.ok(inspectConfig({ codexHome: home }).latestBackup)

  const again = applyFix({ codexHome: home })
  assert.equal(again.already, true)
  assert.equal(listBackups({ codexHome: home }).length, 1)
  assert.notEqual(text, config)
})

test("restores the latest backup", () => {
  const { home, file, config } = fixture()
  applyFix({ codexHome: home })
  const restored = revertLatest({ codexHome: home })
  assert.equal(restored.reverted, true)
  assert.equal(fs.readFileSync(file, "utf8"), config)
})

test("does nothing outside a magpie config", () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "magpie-codex-fix-"))
  fs.writeFileSync(path.join(home, "config.toml"), 'model_provider = "openai"\nmodel = "gpt-5"\n')
  const result = applyFix({ codexHome: home })
  assert.equal(result.applicable, false)
  assert.equal(result.applied, false)
})

test("exposes status, apply and restore tools", async () => {
  const { home } = fixture()
  const { tool } = await CodexHistoryFixTools()
  assert.deepEqual(Object.keys(tool), ["status", "apply", "restore"])
  const before = await tool.status.execute({ codexHome: home })
  assert.equal(before.needsFix, true)
  const applied = await tool.apply.execute({ codexHome: home })
  assert.equal(applied.applied, true)
  const restored = await tool.restore.execute({ codexHome: home })
  assert.equal(restored.reverted, true)
})
