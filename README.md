# RertCLI

一个基于 React & Ink 的 AI 命令行助手。

开源代码可在 npm 包中获取：https://www.npmjs.com/package/rertcli?activeTab=code

## 功能特性

- 终端可视化对话界面
- Cloudflare AI 集成
- 会话持久化存储
- 键盘快捷键操作
- 配置管理

## 安装

```bash
npm install -g rertcli
```

## 使用

```bash
# 启动应用
rertcli

# 显示帮助
rertcli -help

# 显示版本
rertcli -v

# 查看配置
rertcli config list

# 设置配置
rertcli set user-id = your-account-id
rertcli set api-token = your-api-token
```

## 配置项

- `dialogue-path` - 对话存储路径（默认: ~/.rertcli/conversations）
- `user-id` - Cloudflare Account ID
- `api-token` - Cloudflare API Token
- `model` - AI 模型（默认: @cf/meta/llama-3.1-8b-instruct）
- `gateway-id` - Cloudflare AI Gateway ID（可选）

## 许可证

ISC
