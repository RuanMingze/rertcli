import * as fs from 'fs';
import * as path from 'path';
import { spawn } from 'child_process';
import iconv from 'iconv-lite';

export interface CommandResult {
  success: boolean;
  message: string;
}

export interface ParsedCommand {
  type: 'writefile' | 'exec' | null;
  filepath?: string;
  filetext?: string;
  command?: string;
}

export class CommandProcessor {
  static parseCommand(text: string): ParsedCommand | null {
    const termRegex = /\/term:\s*(.+?)(?=\/term:|$)/s;
    const match = text.match(termRegex);
    
    if (!match) {
      return null;
    }

    const fullCommand = match[1].trim();
    
    if (fullCommand.startsWith('rertai.writefile')) {
      const filepathMatch = fullCommand.match(/filepath="([^"]+)"|filepath=([^\s\/]+)/);
      let filepath = '';
      if (filepathMatch) {
        filepath = filepathMatch[1] || filepathMatch[2];
      }
      
      const filetextMatch = fullCommand.match(/filetext="([^"]+)"|filetext=(.+?)(?=\s*\/|$)/s);
      let filetext = '';
      if (filetextMatch) {
        filetext = filetextMatch[1] || (filetextMatch[2] || '').trim();
      }
      
      if (!filepath) {
        return null;
      }

      return {
        type: 'writefile',
        filepath: filepath,
        filetext: filetext
      };
    }

    if (fullCommand.startsWith('rertai.exec')) {
      const commandMatch = fullCommand.match(/cmd="([^"]+)"|cmd=(.+?)(?=\s*\/|$)/s);
      
      if (!commandMatch) {
        return null;
      }

      return {
        type: 'exec',
        command: commandMatch[1] || (commandMatch[2] || '').trim()
      };
    }

    return {
      type: 'exec',
      command: fullCommand
    };
  }

  static resolvePath(filepath: string, workdir: string): string {
    if (path.isAbsolute(filepath)) {
      return filepath;
    }
    return path.resolve(workdir, filepath);
  }

  static async executeWriteFile(filepath: string, content: string, workdir: string = process.cwd()): Promise<CommandResult> {
    try {
      const absolutePath = this.resolvePath(filepath, workdir);
      const dir = path.dirname(absolutePath);
      
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.writeFileSync(absolutePath, content, 'utf-8');
      
      const stats = fs.statSync(absolutePath);
      
      return {
        success: true,
        message: `文件写入成功！\n相对路径: ${filepath}\n绝对路径: ${absolutePath}\n大小: ${stats.size} 字节`
      };
    } catch (error) {
      return {
        success: false,
        message: `文件写入失败！\n路径: ${filepath}\n错误: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  static decodeGBK(data: Buffer | Uint8Array | string): string {
    if (typeof data === 'string') {
      return data;
    }
    const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data);
    return iconv.decode(buffer, 'gbk');
  }

  static async executeCommand(command: string): Promise<CommandResult> {
    return new Promise(async (resolve) => {
      let stdout = '';
      let stderr = '';
      
      const isWindows = process.platform === 'win32';
      const shell = isWindows ? 'cmd.exe' : '/bin/sh';
      const shellArg = isWindows ? '/c' : '-c';
      
      const child = spawn(shell, [shellArg, command], {
        timeout: 30000,
        windowsHide: true
      });
      
      child.stdout?.on('data', (data) => {
        if (isWindows) {
          stdout += this.decodeGBK(data);
        } else {
          stdout += data.toString();
        }
      });
      
      child.stderr?.on('data', (data) => {
        if (isWindows) {
          stderr += this.decodeGBK(data);
        } else {
          stderr += data.toString();
        }
      });
      
      child.on('error', (error) => {
        resolve({
          success: false,
          message: `命令执行失败！\n命令: ${command}\n错误: ${error.message}`
        });
      });
      
      child.on('close', (code) => {
        if (code !== 0) {
          resolve({
            success: false,
            message: `命令执行失败！\n命令: ${command}\n退出码: ${code}\n${stderr}`
          });
          return;
        }

        resolve({
          success: true,
          message: `命令执行成功！\n命令: ${command}\n输出:\n${stdout || '(无输出)'}`
        });
      });
    });
  }

  static extractNonCommandText(text: string): string {
    return text.replace(/\/term:\s*.+?(?=\/term:|$)/gs, '').trim();
  }

  static hasCommand(text: string): boolean {
    return /\/term:\s*/.test(text);
  }
}
