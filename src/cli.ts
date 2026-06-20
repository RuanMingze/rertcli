#!/usr/bin/env node

import React from 'react';
import { render } from 'ink';
import App from './App.js';
import { ConfigManager } from './utils/config.js';
import { checkAdminAndWarn } from './utils/admin.js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const pkgPath = join(__dirname, '..', 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));

function parseArgs(args: string[]): { command: string; params: Record<string, string | boolean> } {
  if (args.length === 0) {
    return { command: 'app', params: {} };
  }
  
  const arg = args[0];
  
  if (arg === '-help' || arg === '--help') {
    return { command: 'help', params: {} };
  }
  
  if (arg === '-v' || arg === '-ver' || arg === '-version' || arg === '--version') {
    return { command: 'version', params: {} };
  }
  
  if (arg === 'settings' || arg === 'config') {
    if (args[1] === 'list') {
      return { command: 'config-list', params: {} };
    }
    if (args[1] === 'reset') {
      return { command: 'config-reset', params: {} };
    }
    return { command: 'config', params: {} };
  }
  
  if (arg === 'set') {
    const key = args[1];
    const equalsIndex = args.indexOf('=');
    
    if (equalsIndex !== -1 && key) {
      const value = args.slice(equalsIndex + 1).join(' ').trim();
      return { command: 'set', params: { key, value } };
    }
  }
  
  return { command: 'app', params: {} };
}

const args = process.argv.slice(2);
const { command, params } = parseArgs(args);
const config = new ConfigManager();

switch (command) {
  case 'version':
    console.log(pkg.version);
    process.exit(0);

  case 'help':
    console.log(`
RertCLI - AI 命令行助手

用法:
  rertcli              启动应用程序
  rertcli -help        显示帮助信息
  rertcli -v           显示版本号
  rertcli config       显示配置命令帮助
  rertcli config list  显示当前配置
  rertcli set <key> = <value>    设置配置项

可配置项:
  dialogue-path    对话存储路径 (默认: ~/.rertcli/conversations)
  user-id         Cloudflare Account ID
  api-token       Cloudflare API Token
  model           AI 模型 (默认: @cf/meta/llama-3.1-8b-instruct)
  gateway-id      Cloudflare AI Gateway ID (可选)

示例:
  rertcli set dialogue-path = ~/my-conversations
  rertcli set user-id = abc123
  rertcli set api-token = xxxxxx
  rertcli set model = @cf/meta/llama-3.1-8b-instruct
  rertcli set gateway-id = my-gateway

当前版本: ${pkg.version}
`);
    process.exit(0);

  case 'config':
    console.log('配置命令:');
    console.log('  rertcli config list     显示当前配置');
    console.log('  rertcli set <key> = <value>    设置配置项');
    console.log('');
    console.log('可配置项:');
    console.log('  dialogue-path    对话存储路径');
    console.log('  user-id           Cloudflare Account ID');
    console.log('  api-token         Cloudflare API Token');
    console.log('  model             AI 模型');
    console.log('  gateway-id        AI Gateway ID (可选)');
    process.exit(0);

  case 'config-list':
    console.log('当前配置:');
    console.log(`  dialogue-path: ${config.get('dialogue-path')}`);
    console.log(`  user-id: ${config.get('user-id') || '(未设置)'}`);
    console.log(`  api-token: ${config.get('api-token') ? '******' : '(未设置)'}`);
    console.log(`  model: ${config.get('model')}`);
    console.log(`  gateway-id: ${config.get('gateway-id') || '(未设置)'}`);
    console.log(`  配置文件: ${config.getConfigPath()}`);
    process.exit(0);

  case 'set':
    if (params.key && params.value !== undefined) {
      config.set(params.key as string, params.value as string);
      console.log(`已设置 ${params.key} = ${params.value}`);
      process.exit(0);
    } else {
      console.log('用法: rertcli set <key> = <value>');
      console.log('使用 rertcli config 查看可配置项');
      process.exit(1);
    }

  default:
    checkAdminAndWarn();
    render(React.createElement(App, { config }));
}
