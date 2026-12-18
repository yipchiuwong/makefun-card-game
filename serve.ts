// Tiny static server for local play (Node 22+, standard library only).
// Browsers refuse ES modules from file://, so serve game/ over HTTP:
//   node serve.ts            -> http://localhost:8080/game/index.html
//   PORT=3000 node serve.ts

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT ?? 8080);
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  const rel = path === '/' ? '/game/index.html' : path;
  const file = normalize(join(root, rel));
  // Only ever serve files inside the project folder.
  if (file !== root.slice(0, -1) && !file.startsWith(root)) {
    res.writeHead(403).end('forbidden');
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
}).listen(port, () => {
  console.log(`Lantern Tide: http://localhost:${port}/game/index.html`);
});
