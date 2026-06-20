import * as os from 'os';
import { execSync } from 'child_process';

export function isAdmin(): boolean {
  if (os.platform() !== 'win32') {
    return !!(process.getuid && process.getuid() === 0);
  }

  try {
    execSync('net session', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

export function checkAdminAndWarn(): void {
  if (!isAdmin() && os.platform() === 'win32') {
    console.log('\n注意：当前非管理员模式运行，部分文件操作可能受限');
    console.log('建议以管理员身份运行以获得完整功能\n');
  }
}