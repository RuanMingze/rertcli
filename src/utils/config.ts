import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

export class ConfigManager {
  private configPath: string;
  private config: Record<string, string>;

  constructor() {
    const homeDir = os.homedir();
    const configDir = path.join(homeDir, '.rertcli');
    
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }
    
    this.configPath = path.join(configDir, 'config.json');
    this.config = this.loadConfig();
  }

  private loadConfig(): Record<string, string> {
    if (fs.existsSync(this.configPath)) {
      try {
        const data = fs.readFileSync(this.configPath, 'utf-8');
        return JSON.parse(data);
      } catch (e) {
        return this.getDefaultConfig();
      }
    }
    return this.getDefaultConfig();
  }

  private getDefaultConfig(): Record<string, string> {
    const homeDir = os.homedir();
    return {
      'dialogue-path': path.join(homeDir, '.rertcli', 'conversations'),
      'user-id': '',
      'api-token': '',
      'model': '@cf/qwen/qwen3-30b-a3b-fp8',
      'gateway-id': '',
      'workdir': process.cwd(),
      'auto-execute': 'false'
    };
  }

  getWorkDir(): string {
    return this.get('workdir') || process.cwd();
  }

  get(key: string): string {
    const defaultConfig = this.getDefaultConfig();
    return this.config[key] || defaultConfig[key] || '';
  }

  set(key: string, value: string): void {
    this.config[key] = value;
    this.saveConfig();
  }

  hasApiConfig(): boolean {
    return !!(this.config['user-id'] && this.config['api-token']);
  }

  getAll(): Record<string, string> {
    return { ...this.getDefaultConfig(), ...this.config };
  }

  getConfigPath(): string {
    return this.configPath;
  }

  getDialoguePath(): string {
    const dialoguePath = this.get('dialogue-path');
    if (!fs.existsSync(dialoguePath)) {
      fs.mkdirSync(dialoguePath, { recursive: true });
    }
    return dialoguePath;
  }

  private saveConfig(): void {
    fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2), 'utf-8');
  }
}
