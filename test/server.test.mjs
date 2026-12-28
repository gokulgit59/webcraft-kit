import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport, getDefaultEnvironment } from '@modelcontextprotocol/sdk/client/stdio.js';
import { serveFixtures } from './serve.mjs';

const server = fileURLToPath(new URL('../mcp/server.mjs', import.meta.url));
const client = new Client({ name: 'test', version: '1.0.0' });
let site;

test.before(async () => {
  site = await serveFixtures();
  // The SDK passes only a few variables to the child, so add the ones Playwright reads.
  const env = getDefaultEnvironment();
  for (const k of ['WEBCRAFT_CHROMIUM', 'PLAYWRIGHT_BROWSERS_PATH']) if (process.env[k]) env[k] = process.env[k];
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [server], env }));
});
test.after(async () => { await client.close(); site?.close(); });

const call = async (name, args) => {
  const r = await client.callTool({ name, arguments: args });
  return { isError: r.isError, text: r.content[0].text };
};

test('lists the three tools', async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(t => t.name).sort(), ['audit_page', 'get_guidelines', 'slop_scan']);
  assert.deepEqual(tools.find(t => t.name === 'audit_page').inputSchema.required, ['url']);
});

test('slop_scan returns findings as JSON', async () => {
  const r = JSON.parse((await call('slop_scan', { source: '<p>Supercharge it 🚀</p>' })).text);
  assert.deepEqual(r.findings.map(f => f.rule), ['emoji', 'hype-words']);
});

test('audit_page audits a served page', async () => {
  const r = JSON.parse((await call('audit_page', { url: `${site.base}/broken.html` })).text);
  assert.ok(r.issues.some(i => i.issue === 'Horizontal scroll'));
});

test('get_guidelines returns every topic', async () => {
  const { tools } = await client.listTools();
  for (const topic of tools.find(t => t.name === 'get_guidelines').inputSchema.properties.topic.enum) {
    const r = await call('get_guidelines', { topic });
    assert.ok(!r.isError && r.text.length > 100, topic);
  }
});

test('rejects bad arguments', async () => {
  assert.ok((await call('audit_page', { url: 'not a url' })).isError);
  assert.ok((await call('get_guidelines', { topic: 'nope' })).isError);
});

test('audit_page can write the report', async () => {
  const r = JSON.parse((await call('audit_page', { url: `${site.base}/good.html`, report: true })).text);
  assert.match(await readFile(r.report, 'utf8'), /No issues found/);
  assert.equal(r.pictures, undefined);
});
