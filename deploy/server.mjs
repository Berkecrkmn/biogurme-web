import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import compression from 'compression';

process.env.ASTRO_NODE_AUTOSTART = 'disabled';
const { handler } = await import('../dist/server/entry.mjs');
const clientDir = new URL('../dist/client/', import.meta.url);
const cachedAssets = new Set(['images', 'fonts'].flatMap(directory => (
  readdirSync(new URL(`${directory}/`, clientDir), { withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => `/${directory}/${entry.name}`)
)));
const legacyImages = JSON.parse(readFileSync(new URL('./legacy-media.json', import.meta.url), 'utf8'));
const compress = compression();
const port = Number(process.env.PORT ?? '4321');
const host = process.env.HOST ?? '0.0.0.0';

createServer((request, response) => {
  const pathname = request.url?.split('?')[0];
  if (pathname && (request.method === 'GET' || request.method === 'HEAD')) {
    const legacyImage = Object.hasOwn(legacyImages, pathname) && legacyImages[pathname];
    if (legacyImage) {
      response.writeHead(301, { Location: legacyImage });
      return response.end();
    }
    if (cachedAssets.has(pathname)) {
      response.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
    }
  }
  compress(request, response, () => handler(request, response));
}).listen(port, host, () => console.log(`Bio Gurme dinleniyor: http://${host}:${port}`));
