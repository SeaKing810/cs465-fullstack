process.env.JWT_SECRET = require('node:crypto').randomBytes(48).toString('hex');
const assert = require('node:assert/strict');
const { before, after, test } = require('node:test');
const fs = require('node:fs/promises');
const path = require('node:path');
const { once } = require('node:events');
const databaseName = `travlr_m7_static_test_${process.pid}_${Date.now()}`;
process.env.MONGODB_URI = `mongodb://${process.env.DB_HOST || '127.0.0.1:27017'}/${databaseName}`;
const app = require('../app');

const publicDir = path.join(__dirname, '..', 'public');
let server;
let baseUrl;

before(async () => {
  await require('../app_api/models/db').ready;
  const Trip = require('../app_api/models/travlr');
  await Trip.init();
  await Trip.insertMany(require('../data/trips.json'));
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  app.locals.apiBaseUrl = baseUrl;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  });
  const db = require('../app_api/models/db');
  await db.ready;
  if (db.connection.name === databaseName) await db.connection.dropDatabase();
  await db.disconnect();
});

test('the seven original HTML pages remain available', async () => {
  const pages = ['index', 'travel', 'rooms', 'meals', 'news', 'about', 'contact'];
  for (const page of pages) {
    const response = await fetch(`${baseUrl}/${page}.html`);
    assert.equal(response.status, 200, page);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.equal(await response.text(), await fs.readFile(path.join(publicDir, `${page}.html`), 'utf8'));
  }
});

test('home and travel render through controllers, a single layout, and shared partials', async () => {
  for (const [url, title, active] of [
    ['/', 'Travlr Getaways', 'Home'],
    ['/travel', 'Travlr Getaways | Travel', 'Travel'],
    ['/travel/', 'Travlr Getaways | Travel', 'Travel']
  ]) {
    const response = await fetch(baseUrl + url);
    assert.equal(response.status, 200, url);
    assert.match(response.headers.get('content-type'), /text\/html/);
    const html = await response.text();
    assert.ok(html.includes(`<title>${title}</title>`), `${url}: controller title`);
    for (const tag of ['html', 'head', 'body']) {
      assert.equal((html.match(new RegExp(`<${tag}(?:\\s|>)`, 'g')) || []).length, 1, `${url}: one ${tag}`);
    }
    assert.equal((html.match(/id="header"/g) || []).length, 1);
    assert.equal((html.match(/id="footer"/g) || []).length, 1);
    assert.doesNotMatch(html, /\{\{/, `${url}: all HBS directives rendered`);
    const selected = html.match(/<li class="selected">\s*<a[^>]*>([^<]+)/);
    assert.equal(selected && selected[1], active, `${url}: active header link`);
    const footer = html.match(/<li class="active">\s*<a[^>]*>([^<]+)/);
    assert.equal(footer && footer[1], active, `${url}: active footer link`);
    if (url.startsWith('/travel')) {
      for (const name of ['Gale Reef', 'Dawson’s Reef', 'Claire’s REEF']) {
        assert.ok(html.includes(name), `${url}: ${name}`);
      }
      assert.doesNotMatch(html, /href="travel\.html"/);
    }
    for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const target = new URL(match[1], baseUrl + url);
      if (target.origin !== baseUrl) continue;
      assert.equal((await fetch(target)).status, 200, `${url} -> ${target.pathname}`);
    }
  }
});

test('every public page directs Travel navigation to the MVC route', async () => {
  for (const page of ['index', 'travel', 'rooms', 'meals', 'news', 'about', 'contact']) {
    const html = await (await fetch(`${baseUrl}/${page}.html`)).text();
    assert.match(html, /href="\/travel">Travel<\/a>/, page);
    assert.doesNotMatch(html, /href="travel\.html"/, page);
  }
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

test('an unknown page renders the HBS error view with HTTP 404', async () => {
  const response = await fetch(`${baseUrl}/missing-module-two-page.html`);
  assert.equal(response.status, 404);
  assert.match(await response.text(), /Not Found/);
});
