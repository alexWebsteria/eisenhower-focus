import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'

const root = process.cwd()
const distributionDirectory = resolve(root, 'dist')
const serverDirectory = resolve(root, 'dist/server')

await rm(serverDirectory, { recursive: true, force: true })
await mkdir(serverDirectory, { recursive: true })

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
}

const files = ['index.html']
const assetsDirectory = resolve(distributionDirectory, 'assets')
for (const file of await readdir(assetsDirectory)) {
  files.push(`assets/${file}`)
}

const assets = Object.fromEntries(
  await Promise.all(
    files.map(async (file) => [
      `/${file}`,
      {
        body: (await readFile(resolve(distributionDirectory, file))).toString('base64'),
        contentType: contentTypes[extname(file)] ?? 'application/octet-stream',
      },
    ]),
  ),
)

const worker = `
const assets = ${JSON.stringify(assets)};

function decode(base64) {
  const binary = atob(base64);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const asset = assets[url.pathname] ?? assets['/index.html'];
    const isHtml = !assets[url.pathname];
    const headers = new Headers({ 'Content-Type': asset.contentType });
    headers.set('Cache-Control', isHtml ? 'no-cache' : 'public, max-age=31536000, immutable');
    return new Response(request.method === 'HEAD' ? null : decode(asset.body), { headers });
  },
};
`.trimStart()

await writeFile(resolve(serverDirectory, 'index.js'), worker)
