import { applyFix, inspectConfig, resolveCodexHome, revertLatest } from "./lib/fix.mjs"

const home = (args) => resolveCodexHome(args?.codexHome)
const codexHomeArg = {
  type: "string",
  description: "Optional Codex home. Defaults to CODEX_HOME or ~/.codex.",
}

export async function CodexHistoryFixTools() {
  return {
    tool: {
      status: {
        description:
          "Check whether Codex's config still has the slow history/MCP settings this magpie plugin fixes. Read-only.",
        args: {
          type: "object",
          properties: { codexHome: codexHomeArg },
        },
        async execute(args) {
          return inspectConfig({ codexHome: home(args) })
        },
      },
      apply: {
        description:
          "Apply the Codex history fix: point ChatGPT lookups at the local magpie gateway, disable remote apps/plugins, and shorten known MCP startup timeouts. A timestamped config backup is made first.",
        args: {
          type: "object",
          properties: { codexHome: codexHomeArg },
        },
        async execute(args) {
          return applyFix({ codexHome: home(args) })
        },
      },
      restore: {
        description:
          "Restore the newest config.toml backup made by this plugin. The plugin's auto-fix option is left unchanged, so turn auto-fix off in the settings panel if it should not reapply on the next restart.",
        args: {
          type: "object",
          properties: { codexHome: codexHomeArg },
        },
        async execute(args) {
          return revertLatest({ codexHome: home(args) })
        },
      },
    },
  }
}
