import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const playwright = 'node_modules/@playwright/test/cli.js';
const controller = new AbortController();
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => controller.abort(new Error(`Release tests interrupted by ${signal}`)));
}

async function run(command, args, env = process.env) {
  const child = spawn(command, args, { env, stdio: 'inherit', signal: controller.signal });
  const [code, signal] = await once(child, 'exit');
  if (code !== 0) throw new Error(`${command} ${args.join(' ')} exited with ${code ?? signal}`);
}

async function verifyReport(file) {
  const { stats } = JSON.parse(await readFile(file, 'utf8'));
  if (!(stats.expected + stats.flaky > 0) || stats.skipped || stats.unexpected)
    throw new Error(`Expected real passing coverage with no skipped cases in ${file}`);
}

async function stopReceiver(receiver) {
  if (!receiver?.pid) return;
  try {
    process.kill(-receiver.pid, 'SIGTERM');
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
  }
  if (receiver.exitCode === null && receiver.signalCode === null) await once(receiver, 'exit');
}

const root = await mkdtemp(join(tmpdir(), 'systema-php-'));
let receiver;
let receiverLog = '';
try {
  await run('php', ['-l', 'nas/systema-backup.php']);
  receiver = spawn(
    'php',
    [
      '-d',
      'display_errors=0',
      '-d',
      'post_max_size=8M',
      '-d',
      'upload_max_filesize=8M',
      '-S',
      '127.0.0.1:0',
      '-t',
      root,
    ],
    {
      env: { ...process.env, PHP_CLI_SERVER_WORKERS: '4' },
      detached: true,
      stdio: ['ignore', 'ignore', 'pipe'],
    },
  );
  receiver.stderr.on('data', (chunk) => {
    receiverLog = (receiverLog + chunk.toString()).slice(-12000);
  });
  const url = await new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => finish(new Error('PHP receiver did not start on loopback')),
      10_000,
    );
    function finish(error, url) {
      clearTimeout(timer);
      controller.signal.removeEventListener('abort', aborted);
      if (error) reject(error);
      else resolve(url);
    }
    const aborted = () => finish(controller.signal.reason);
    controller.signal.addEventListener('abort', aborted, { once: true });
    receiver.once('error', finish);
    receiver.once('exit', () => finish(new Error('PHP receiver stopped')));
    receiver.stderr.on('data', () => {
      const url = receiverLog.match(/\((http:\/\/127\.0\.0\.1:\d+)\) started/)?.[1];
      if (url) finish(null, url);
    });
  });
  const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
  if (response.status !== 404)
    throw new Error(`Unexpected response from the isolated PHP server: ${response.status}`);

  const phpReport = 'playwright-report/php.json';
  await rm(phpReport, { force: true });
  await run(
    process.execPath,
    [playwright, 'test', 'tests/e2e/php-receiver.spec.ts', '--output', 'test-results/php'],
    {
      ...process.env,
      SYSTEMA_PHP_URL: url,
      SYSTEMA_PHP_ROOT: root,
      SYSTEMA_BROWSER_REPORT: phpReport,
    },
  );
  await verifyReport(phpReport);
} catch (error) {
  if (receiverLog) console.error(receiverLog);
  throw error;
} finally {
  await stopReceiver(receiver);
  await rm(root, { recursive: true, force: true });
}

const pwaReport = 'playwright-report/pwa.json';
await rm(pwaReport, { force: true });
await run(process.execPath, [playwright, 'test', '-c', 'playwright.pwa.config.ts']);
await verifyReport(pwaReport);
