import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const PAGES = ['good.html', 'broken.html'];

// Serves the two fixture pages on a loopback port.
export async function serveFixtures(port = 0) {
  const server = createServer(async (req, res) => {
    const name = req.url.slice(1);
    if (!PAGES.includes(name)) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(await readFile(new URL(`fixtures/${name}`, import.meta.url)));
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(port, '127.0.0.1', ok));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}
