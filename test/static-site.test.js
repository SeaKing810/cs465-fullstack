const assert = require('node:assert/strict');
const { before, after, test } = require('node:test');
const fs = require('node:fs/promises');
const path = require('node:path');
const { once } = require('node:events');
const app = require('../app');

const publicDir = path.join(__dirname, '..', 'public');
let server;
let baseUrl;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  });
});

test('the home URL and all seven HTML pages serve the supplied static content', async () => {
  const pages = ['index', 'travel', 'rooms', 'meals', 'news', 'about', 'contact'];
  for (const page of pages) {
    const response = await fetch(`${baseUrl}/${page}.html`);
    assert.equal(response.status, 200, page);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.equal(await response.text(), await fs.readFile(path.join(publicDir, `${page}.html`), 'utf8'));
  }
  const home = await fetch(baseUrl);
  assert.equal(home.status, 200);
  assert.equal(await home.text(), await fs.readFile(path.join(publicDir, 'index.html'), 'utf8'));
});

test('all local HTML references, CSS images, and supplied image files load', async () => {
  const urls = new Set(['/css/style.css']);
  for (const file of await fs.readdir(publicDir)) {
    if (!file.endsWith('.html')) continue;
    const html = await fs.readFile(path.join(publicDir, file), 'utf8');
    for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const url = new URL(match[1], `${baseUrl}/${file}`);
      if (url.origin === baseUrl) urls.add(url.pathname);
    }
    assert.doesNotMatch(html, /(?:href|src)=[“”]/, `${file}: malformed attribute quote`);
  }
  const css = await fs.readFile(path.join(publicDir, 'css/style.css'), 'utf8');
  for (const match of css.matchAll(/url\(['"]?([^)'"\s]+)['"]?\)/g)) {
    const url = new URL(match[1], `${baseUrl}/css/style.css`);
    if (url.origin === baseUrl) urls.add(url.pathname);
  }
  for (const file of await fs.readdir(path.join(publicDir, 'images'))) {
    urls.add(`/images/${file}`);
  }
  for (const url of urls) {
    const response = await fetch(baseUrl + url);
    assert.equal(response.status, 200, url);
    if (url.endsWith('.css')) assert.match(response.headers.get('content-type'), /text\/css/);
    if (/\.(png|jpg)$/.test(url)) assert.match(response.headers.get('content-type'), /image\//);
    assert.ok((await response.arrayBuffer()).byteLength > 0, `${url}: empty response`);
  }
});

test('an unknown page returns HTTP 404', async () => {
  const response = await fetch(`${baseUrl}/missing-module-one-page.html`);
  assert.equal(response.status, 404);
  assert.match(await response.text(), /Not Found/);
});
