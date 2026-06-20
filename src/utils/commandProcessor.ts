import * as fs from 'fs';
import * as path from 'path';
import { spawn } from 'child_process';
import iconv from 'iconv-lite';

export interface CommandResult {
  success: boolean;
  message: string;
}

export interface ParsedCommand {
  type: 'writefile' | 'exec' | 'cd' | 'cat' | 'ls' | 'edit' | 'rewrite' | 'copy' | 'move' | 'delete' | null;
  filepath?: string;
  filetext?: string;
  command?: string;
  directory?: string;
  oldtext?: string;
  destpath?: string;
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

    if (fullCommand.startsWith('rertai.cd')) {
      const dirMatch = fullCommand.match(/dir="([^"]+)"|dir=(.+?)(?=\s*\/|$)/s);
      
      if (!dirMatch) {
        return null;
      }

      return {
        type: 'cd',
        directory: dirMatch[1] || (dirMatch[2] || '').trim()
      };
    }

    if (fullCommand.startsWith('rertai.cat')) {
      const filepathMatch = fullCommand.match(/filepath="([^"]+)"|filepath=([^\s\/]+)/);
      
      if (!filepathMatch) {
        return null;
      }

      return {
        type: 'cat',
        filepath: filepathMatch[1] || filepathMatch[2]
      };
    }

    if (fullCommand.startsWith('rertai.ls')) {
      const dirMatch = fullCommand.match(/dir="([^"]+)"|dir=(.+?)(?=\s*\/|$)/s);
      
      return {
        type: 'ls',
        directory: dirMatch ? (dirMatch[1] || (dirMatch[2] || '').trim()) : ''
      };
    }

    if (fullCommand.startsWith('rertai.edit')) {
      const filepathMatch = fullCommand.match(/filepath="([^"]+)"|filepath=([^\s\/]+)/);
      const oldtextMatch = fullCommand.match(/oldtext="([^"]+)"|oldtext=(.+?)(?=\s*\/|$)/s);
      const newtextMatch = fullCommand.match(/newtext="([^"]+)"|newtext=(.+?)(?=\s*\/|$)/s);
      
      if (!filepathMatch || !oldtextMatch || !newtextMatch) {
        return null;
      }

      return {
        type: 'edit',
        filepath: filepathMatch[1] || filepathMatch[2],
        oldtext: oldtextMatch[1] || (oldtextMatch[2] || '').trim(),
        filetext: newtextMatch[1] || (newtextMatch[2] || '').trim()
      };
    }

    if (fullCommand.startsWith('rertai.rewrite')) {
      const filepathMatch = fullCommand.match(/filepath="([^"]+)"|filepath=([^\s\/]+)/);
      const filetextMatch = fullCommand.match(/filetext="([^"]+)"|filetext=(.+?)(?=\s*\/|$)/s);
      
      if (!filepathMatch || !filetextMatch) {
        return null;
      }

      return {
        type: 'rewrite',
        filepath: filepathMatch[1] || filepathMatch[2],
        filetext: filetextMatch[1] || (filetextMatch[2] || '').trim()
      };
    }

    if (fullCommand.startsWith('rertai.copy')) {
      const srcMatch = fullCommand.match(/src="([^"]+)"|src=([^\s\/]+)/);
      const destMatch = fullCommand.match(/dest="([^"]+)"|dest=(.+?)(?=\s*\/|$)/s);
      
      if (!srcMatch || !destMatch) {
        return null;
      }

      return {
        type: 'copy',
        filepath: srcMatch[1] || srcMatch[2],
        destpath: destMatch[1] || (destMatch[2] || '').trim()
      };
    }

    if (fullCommand.startsWith('rertai.move')) {
      const srcMatch = fullCommand.match(/src="([^"]+)"|src=([^\s\/]+)/);
      const destMatch = fullCommand.match(/dest="([^"]+)"|dest=(.+?)(?=\s*\/|$)/s);
      
      if (!srcMatch || !destMatch) {
        return null;
      }

      return {
        type: 'move',
        filepath: srcMatch[1] || srcMatch[2],
        destpath: destMatch[1] || (destMatch[2] || '').trim()
      };
    }

    if (fullCommand.startsWith('rertai.delete')) {
      const filepathMatch = fullCommand.match(/filepath="([^"]+)"|filepath=([^\s\/]+)/);
      
      if (!filepathMatch) {
        return null;
      }

      return {
        type: 'delete',
        filepath: filepathMatch[1] || filepathMatch[2]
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
        message: `文件写入成功！\n路径: ${absolutePath}\n文件大小: ${stats.size} 字节`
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

  static async executeCd(directory: string, workdir: string = process.cwd()): Promise<CommandResult> {
    try {
      const absolutePath = this.resolvePath(directory, workdir);
      
      if (!fs.existsSync(absolutePath)) {
        return {
          success: false,
          message: `目录不存在！\n路径: ${absolutePath}`
        };
      }
      
      if (!fs.statSync(absolutePath).isDirectory()) {
        return {
          success: false,
          message: `不是有效的目录！\n路径: ${absolutePath}`
        };
      }

      return {
        success: true,
        message: `工作目录已切换到：${absolutePath}`
      };
    } catch (error) {
      return {
        success: false,
        message: `切换目录失败！\n路径: ${directory}\n错误: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  static async executeCat(filepath: string, workdir: string = process.cwd()): Promise<CommandResult> {
    try {
      const absolutePath = this.resolvePath(filepath, workdir);
      
      if (!fs.existsSync(absolutePath)) {
        return {
          success: false,
          message: `文件不存在！\n路径: ${absolutePath}`
        };
      }
      
      if (!fs.statSync(absolutePath).isFile()) {
        return {
          success: false,
          message: `不是有效的文件！\n路径: ${absolutePath}`
        };
      }

      const content = fs.readFileSync(absolutePath, 'utf-8');
      
      return {
        success: true,
        message: `文件内容:\n${content}`
      };
    } catch (error) {
      return {
        success: false,
        message: `读取文件失败！\n路径: ${filepath}\n错误: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  static async executeLs(directory: string = '', workdir: string = process.cwd()): Promise<CommandResult> {
    try {
      const targetDir = directory ? this.resolvePath(directory, workdir) : workdir;
      
      if (!fs.existsSync(targetDir)) {
        return {
          success: false,
          message: `目录不存在！\n路径: ${targetDir}`
        };
      }
      
      if (!fs.statSync(targetDir).isDirectory()) {
        return {
          success: false,
          message: `不是有效的目录！\n路径: ${targetDir}`
        };
      }

      const files = fs.readdirSync(targetDir);
      const fileList = files.map(file => {
        const filePath = path.join(targetDir, file);
        const stats = fs.statSync(filePath);
        const isDir = stats.isDirectory();
        return { name: file, isDirectory: isDir };
      });

      const dirs = fileList.filter(f => f.isDirectory).map(f => `[DIR]  ${f.name}`);
      const filesOnly = fileList.filter(f => !f.isDirectory).map(f => `       ${f.name}`);
      
      const output = [
        `目录: ${targetDir}`,
        '',
        ...dirs,
        ...filesOnly,
        '',
        `${fileList.length} 个文件/目录`
      ].join('\n');

      return {
        success: true,
        message: output
      };
    } catch (error) {
      return {
        success: false,
        message: `列出目录失败！\n路径: ${directory || workdir}\n错误: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  static async executeEdit(filepath: string, oldtext: string, newtext: string, workdir: string = process.cwd()): Promise<CommandResult> {
    try {
      const absolutePath = this.resolvePath(filepath, workdir);
      
      if (!fs.existsSync(absolutePath)) {
        return {
          success: false,
          message: `文件不存在！\n路径: ${absolutePath}`
        };
      }
      
      if (!fs.statSync(absolutePath).isFile()) {
        return {
          success: false,
          message: `不是有效的文件！\n路径: ${absolutePath}`
        };
      }

      const content = fs.readFileSync(absolutePath, 'utf-8');
      
      if (!content.includes(oldtext)) {
        return {
          success: false,
          message: `文件中未找到要替换的内容！\n路径: ${absolutePath}\n查找内容: ${oldtext.length > 50 ? oldtext.substring(0, 50) + '...' : oldtext}`
        };
      }

      const newContent = content.replace(oldtext, newtext);
      fs.writeFileSync(absolutePath, newContent, 'utf-8');
      
      const stats = fs.statSync(absolutePath);
      
      return {
        success: true,
        message: `文件编辑成功！\n路径: ${absolutePath}\n替换内容: ${oldtext.length > 50 ? oldtext.substring(0, 50) + '...' : oldtext}\n新内容: ${newtext.length > 50 ? newtext.substring(0, 50) + '...' : newtext}\n文件大小: ${stats.size} 字节`
      };
    } catch (error) {
      return {
        success: false,
        message: `编辑文件失败！\n路径: ${filepath}\n错误: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  static async executeRewrite(filepath: string, filetext: string, workdir: string = process.cwd()): Promise<CommandResult> {
    try {
      const absolutePath = this.resolvePath(filepath, workdir);
      
      if (!fs.existsSync(absolutePath)) {
        return {
          success: false,
          message: `文件不存在！\n路径: ${absolutePath}`
        };
      }
      
      if (!fs.statSync(absolutePath).isFile()) {
        return {
          success: false,
          message: `不是有效的文件！\n路径: ${absolutePath}`
        };
      }

      fs.writeFileSync(absolutePath, filetext, 'utf-8');
      
      const stats = fs.statSync(absolutePath);
      
      const preview = filetext.length > 100 ? filetext.substring(0, 100) + '...' : filetext;
      
      return {
        success: true,
        message: `文件重写成功！\n路径: ${absolutePath}\n新内容预览:\n${preview}\n文件大小: ${stats.size} 字节`
      };
    } catch (error) {
      return {
        success: false,
        message: `重写文件失败！\n路径: ${filepath}\n错误: ${error instanceof Error ? error.message : String(error)}`
      };
    }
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

  static async executeCopy(src: string, dest: string, workdir: string = process.cwd()): Promise<CommandResult> {
    try {
      const srcPath = this.resolvePath(src, workdir);
      const destPath = this.resolvePath(dest, workdir);
      
      if (!fs.existsSync(srcPath)) {
        return {
          success: false,
          message: `源文件不存在！\n路径: ${srcPath}`
        };
      }
      
      if (!fs.statSync(srcPath).isFile()) {
        return {
          success: false,
          message: `源路径不是有效的文件！\n路径: ${srcPath}`
        };
      }

      fs.copyFileSync(srcPath, destPath);
      
      const stats = fs.statSync(destPath);
      
      return {
        success: true,
        message: `文件复制成功！\n源路径: ${srcPath}\n目标路径: ${destPath}\n文件大小: ${stats.size} 字节`
      };
    } catch (error) {
      return {
        success: false,
        message: `复制文件失败！\n源路径: ${src}\n目标路径: ${dest}\n错误: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  static async executeMove(src: string, dest: string, workdir: string = process.cwd()): Promise<CommandResult> {
    try {
      const srcPath = this.resolvePath(src, workdir);
      const destPath = this.resolvePath(dest, workdir);
      
      if (!fs.existsSync(srcPath)) {
        return {
          success: false,
          message: `源文件不存在！\n路径: ${srcPath}`
        };
      }
      
      if (!fs.statSync(srcPath).isFile()) {
        return {
          success: false,
          message: `源路径不是有效的文件！\n路径: ${srcPath}`
        };
      }

      fs.renameSync(srcPath, destPath);
      
      return {
        success: true,
        message: `文件移动成功！\n源路径: ${srcPath}\n目标路径: ${destPath}`
      };
    } catch (error) {
      return {
        success: false,
        message: `移动文件失败！\n源路径: ${src}\n目标路径: ${dest}\n错误: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  static async executeDelete(filepath: string, workdir: string = process.cwd()): Promise<CommandResult> {
    try {
      const absolutePath = this.resolvePath(filepath, workdir);
      
      if (!fs.existsSync(absolutePath)) {
        return {
          success: false,
          message: `文件不存在！\n路径: ${absolutePath}`
        };
      }
      
      if (!fs.statSync(absolutePath).isFile()) {
        return {
          success: false,
          message: `不是有效的文件！\n路径: ${absolutePath}`
        };
      }

      fs.unlinkSync(absolutePath);
      
      return {
        success: true,
        message: `文件删除成功！\n路径: ${absolutePath}`
      };
    } catch (error) {
      return {
        success: false,
        message: `删除文件失败！\n路径: ${filepath}\n错误: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }
}