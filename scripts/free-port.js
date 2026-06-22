/**
 * Frees a TCP port before starting dev servers (Windows + Unix).
 * Usage: node scripts/free-port.js 4000
 */
import { execSync } from 'child_process';

const port = process.argv[2] ?? '4000';

function freePortWindows(p) {
  try {
    const output = execSync(`netstat -ano | findstr :${p}`, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
    const pids = new Set();
    for (const line of output.split('\n')) {
      if (!line.includes('LISTENING')) continue;
      const parts = line.trim().split(/\s+/);
      const pid = parts[parts.length - 1];
      if (pid && pid !== '0') pids.add(pid);
    }
    for (const pid of pids) {
      try {
        execSync(`taskkill /PID ${pid} /F`, { stdio: 'ignore' });
        console.log(`[free-port] Stopped process ${pid} on port ${p}`);
      } catch {
        // process may have already exited
      }
    }
  } catch {
    // port not in use
  }
}

function freePortUnix(p) {
  try {
    execSync(`lsof -ti:${p} | xargs kill -9 2>/dev/null`, { stdio: 'ignore', shell: true });
    console.log(`[free-port] Freed port ${p}`);
  } catch {
    // port not in use
  }
}

if (process.platform === 'win32') {
  freePortWindows(port);
} else {
  freePortUnix(port);
}
