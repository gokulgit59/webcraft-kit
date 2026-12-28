// Audits the broken example page and writes report.html: npm run demo
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { serveFixtures } from '../test/serve.mjs';

const site = await serveFixtures();
const cli = fileURLToPath(new URL('../mcp/cli.mjs', import.meta.url));
const child = spawn(process.execPath, [cli, `${site.base}/broken.html`, '--out', 'report.html'], { stdio: 'inherit' });
child.on('close', code => { site.close(); process.exitCode = code ?? 2; });
