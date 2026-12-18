# Codex History Fix for magpie

一个 magpie 工具插件：安装后自动修复 Codex 通过 magpie 使用模型时，历史对话和模型加载长时间卡住的问题。

没有独立页面，也没有额外的设置面板。所有开关就在 **Plugins → 已安装 → 本插件 → 选项** 的 JSON 里；插件还会给 agent 提供三个 MCP 工具。

An unofficial magpie tools plugin that fixes slow Codex history and model loading when Codex runs on magpie. It applies the fix on install; its controls live in the plugin row's **Options** JSON, with `status` / `apply` / `restore` tools for agents.

## 它解决什么

Codex 桌面端打开历史会话时会同步等待：

- 远程 `codex_apps` MCP（`chatgpt.com/backend-api/ps/mcp`）
- ChatGPT 插件目录（`chatgpt.com/backend-api/...`）
- 本地 MCP 服务的启动超时

访问 ChatGPT 很慢时，这些请求会把“打开历史对话”拖到 1–7 分钟。插件只改 Codex 配置，不碰会话文件：

- `chatgpt_base_url` 指向本机 magpie 网关
- `[features] apps = false`
- `[features] remote_plugin = false`
- `magpie`、`playwright`、`threejs-devtools` 的 `startup_timeout_sec` 降到 15 秒

每次实际修改前自动备份为 `config.toml.bak.magpie-codex-history-fix.<时间>`。

## 安装

从 GitHub：

```sh
magpie plugin add github:Pz0120/magpie-codex-history-fix
```

本地：

```sh
magpie plugin add ./path/to/codex-history-fix
```

插件默认 `autoFix: true`，安装/启用后立即检查并修复。之后完全退出并重新打开 Codex 桌面端。

## 选项（插件管理页）

点插件行的 **选项**，会看到：

```json
{
  "autoFix": true,
  "restoreOnce": false,
  "codexHome": "",
  "_help": "autoFix=true 自动修复；restoreOnce=true 恢复一次。恢复时建议同时设置 autoFix=false；重新开启自动修复需先设 false 保存，再设 true。"
}
```

含义：

- `autoFix: true`：每次插件宿主加载时，发现配置未修复就自动修复。
- `autoFix: false`：停止自动修复，不再改配置。
- `restoreOnce: true`：恢复最近一次由本插件生成的备份。恢复后插件会暂停自动修复，避免立刻又改回去。
- `codexHome`：留空用 `CODEX_HOME` 或 `~/.codex`；测试时可指向别的目录。
- `_help`：只是给 Options 编辑器看的说明，插件忽略。

常见操作：

- **恢复**：把 `autoFix` 设为 `false`，`restoreOnce` 设为 `true`，保存。
- **再次修复**：把 `restoreOnce` 设为 `false`、`autoFix` 设为 `false` 保存一次（清除暂停状态），再把 `autoFix` 设为 `true` 保存。
- **再恢复一次**：先把 `restoreOnce` 设为 `false` 保存，再设为 `true` 保存。

## MCP 工具

插件给 agent 提供三个工具：

- `magpie-codex-history-fix_status`：只读检查配置
- `magpie-codex-history-fix_apply`：应用修复并返回改动
- `magpie-codex-history-fix_restore`：恢复最近一次备份

工具与 Options 使用同一套备份逻辑。`restore` 工具不会修改 Options，所以如果 `autoFix` 仍为 `true`，下次插件重启可能会再次修复；需要先在 Options 里关闭 `autoFix`。

## 与已有插件的区别

最接近的是 `@magpie-community/middleware-codex-history`，但它只改写发往模型的 Responses 请求，处理切换供应商后的历史密文/item ID 兼容，**不修改 Codex 配置**，也不需要重启 Codex。

本插件解决的是另一段：Codex 启动/打开历史时被远程插件和 MCP 请求阻塞。它修改的是 `config.toml`，因此有备份、恢复和自动修复开关。两者互补，不是重复实现。

## 发布到 magpie

### 1. Discover → Unofficial（无需审核）

把仓库推到 GitHub，并加 topic：

```sh
gh repo edit --add-topic magpie-plugin
```

magpie 读取仓库根目录的 `package.json`；最多约 10 分钟后出现在 **Plugins → Discover → Unofficial**。未发布的 npm 包会直接从 GitHub 安装，所以 `index.mjs`、`hooks.mjs`、`lib/` 都要提交。

### 2. 官方社区列表（需要 PR）

想进入 `magpie-community/plugins` 的 `registry.json`，需要 PR：

- 放进它的 `packages/`，或先发布到 npm；
- registry 条目：`package`、`name`、`kind: "tools"`、`summary`（en/zh）；
- 提供 README、测试和改动说明。

由于插件会修改另一个应用的配置，PR 里需要明确：**默认自动修复、修改前备份、可在 Options 中恢复、可关闭 autoFix**。

## 开发

```sh
npm test
```

测试只使用临时目录，不会改真实 `~/.codex`。

## 说明

- 只修改 `config.toml` 中列出的键，不读取或上传密钥。
- 关闭 `apps` / `remote_plugin` 后，Codex 的 ChatGPT Apps 和远程插件目录不可用；恢复备份即可还原。
- 需要 magpie 支持 `magpie.hooks` 和插件工具（Magpie 0.1.1273+）。
- 不是 OpenAI 或 magpie 官方项目；发布前请自行选择并添加 `LICENSE`。
