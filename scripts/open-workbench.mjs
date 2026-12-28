// Double-click launcher for the private Windows workspace. No credentials in URLs.
import { existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const app = fileURLToPath(new URL('../', import.meta.url));
process.chdir(app);
const address = 'http://127.0.0.1:4180/';
const checkOnly = process.argv[2] === '--check';
async function online() {
  let res;
  try {
    res = await fetch(address + 'api/desk/overview', {
      redirect: 'error',
      signal: AbortSignal.timeout(3000),
    });
  } catch (e) {
    if (e.cause?.code === 'ECONNREFUSED') return false;
    throw new Error('Cannot verify port 4180. Inspect the running service before starting a new instance.');
  }
  const state = res.ok && (await res.json());
  if (!state?.built || !Number.isInteger(state.stats?.messages) || !state.moderation)
    throw new Error('Port 4180 is in use by another application.');
  return true;
}
if (!(await online())) {
  if (checkOnly) throw new Error('NiniSite Watch is not running.');
  if (!existsSync(process.env.WORKBENCH_INDEX || resolve(app, '../data/workbench.sqlite')))
    throw new Error('Missing private search snapshot. See reports/workbench.md in the main project.');
  if (!existsSync('node_modules/typescript/bin/tsc'))
    throw new Error('Install dashboard dependencies first using npm ci in manager-dashboard.');
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.json'], {
    stdio: 'inherit',
  });
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.server.json'], {
    stdio: 'inherit',
  });
  execFileSync(process.execPath, ['scripts/copy-static.mjs'], { stdio: 'inherit' });
  process.env.PORT = '4180';
  await import('../dist/server/workbench.js');
  await wait(300);
  if (!(await online())) throw new Error('NiniSite Watch could not start.');
  console.log('Keep this window open while working. Press Ctrl+C to stop the server.');
}
console.log('NiniSite Watch ready at ' + address);
if (!checkOnly && process.argv[2] !== '--serve' && process.platform === 'win32') {
  const browser = spawn('explorer.exe', [address], { stdio: 'ignore', windowsHide: true });
  browser.on('error', () => console.warn('Use the local link above to open your browser.'));
  browser.unref();
}
