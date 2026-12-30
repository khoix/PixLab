/**
 * The itch.io build as itch.io shows it: in a frame, from another site.
 *
 * Two servers, because the point is that they are two. The game is on
 * `127.0.0.1` and the page around it on `localhost`, which a browser treats as
 * different sites, so storage, focus and full screen follow the rules they
 * follow on itch.io. The game sits in a numbered folder, as an upload does.
 */

import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';

const root = resolve('dist-itch');
const GAME_PORT = 4175;
const PAGE_PORT = 4174;
const FOLDER = '/html/1234567/';
const TYPES = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.txt': 'text/plain',
  '.m4a': 'audio/mp4',
  '.json': 'application/json',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
  '.webm': 'audio/webm',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
};

createServer((request, response) => {
  const path = decodeURIComponent((request.url ?? '/').split('?')[0]);
  const file = resolve(join(root, path.slice(FOLDER.length)));
  const inside = path.startsWith(FOLDER) && file.startsWith(root + sep);
  if (!inside || !existsSync(file) || !statSync(file).isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    'content-length': statSync(file).size,
  });
  createReadStream(file).pipe(response);
}).listen(GAME_PORT, '127.0.0.1');

createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html' });
  response.end(`<!doctype html><meta name="viewport" content="width=device-width">
<body style="margin:0;background:#345">
<iframe id="game" title="game" allow="autoplay; fullscreen *; gamepad" allowfullscreen
  style="border:0;display:block;width:min(960px,100vw);height:720px"
  src="http://127.0.0.1:${GAME_PORT}${FOLDER}index.html"></iframe>
<button id="outside">Comment</button>`);
}).listen(PAGE_PORT, 'localhost');
