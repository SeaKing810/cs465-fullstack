const assert = require('node:assert/strict');
const { test, after } = require('node:test');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const hbs = require('hbs');
const app = require('../app');
after(async () => {
  const db = require('../app_server/models/db');
  await db.ready;
  await db.disconnect();
});

const root = path.resolve(__dirname, '..');
const siteList = html => html.match(/<ul id="sites">([\s\S]*?)<\/ul>/)[1];

async function close(server) {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}

test('Travel renders every JSON trip, its image, and formatted description', async () => {
  const trips = JSON.parse(await fs.readFile(path.join(root, 'data/trips.json'), 'utf8'));
  assert.equal(trips.length, 3);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const response = await fetch(base + '/travel');
    assert.equal(response.status, 200);
    const html = await response.text();
    const list = siteList(html);
    assert.equal((list.match(/<li>/g) || []).length, trips.length);
    assert.equal((list.match(/<p>/g) || []).length, 6);
    for (const trip of trips) {
      assert.ok(list.includes(hbs.handlebars.escapeExpression(trip.name)));
      assert.ok(list.includes(`src="/images/${trip.image}"`));
      assert.ok(list.includes(trip.description));
      assert.ok(trip.description.startsWith(`<p>${trip.name} `));
      assert.equal((await fetch(base + '/images/' + trip.image)).status, 200);
    }
    const original = await (await fetch(base + '/travel.html')).text();
    assert.notEqual(siteList(original), list);
    assert.doesNotMatch(list, /\{\{|&lt;p&gt;/);
  } finally {
    await close(server);
  }
});

test('changing only JSON updates a trip and adds a fourth trip after restart', async () => {
  // Run an isolated copy so the submitted three-trip fixture is never changed.
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'travlr-json-'));
  let child;
  try {
    for (const entry of ['app.js', 'app_server', 'data', 'public']) {
      await fs.cp(path.join(root, entry), path.join(temp, entry), { recursive: true });
    }
    await fs.symlink(path.join(root, 'node_modules'), path.join(temp, 'node_modules'), 'junction');
    const file = path.join(temp, 'data/trips.json');
    const trips = JSON.parse(await fs.readFile(file, 'utf8'));
    trips[0].name = 'Updated JSON Reef';
    trips[0].description = '<p>Updated JSON Reef comes from the changed data file.</p>';
    trips.push({ name: 'Fourth JSON Reef', image: 'reef2.jpg', description: '<p>Fourth JSON Reef is added without changing the template.</p>' });
    await fs.writeFile(file, JSON.stringify(trips));
    const source = "const app=require(process.argv[1]);const s=app.listen(0,'127.0.0.1',()=>process.send({port:s.address().port}));";
    child = spawn(process.execPath, ['-e', source, path.join(temp, 'app.js')], {
      cwd: os.tmpdir(), stdio: ['ignore', 'ignore', 'pipe', 'ipc']
    });
    const [message] = await once(child, 'message', { signal: AbortSignal.timeout(10000) });
    const response = await fetch(`http://127.0.0.1:${message.port}/travel`);
    assert.equal(response.status, 200);
    const list = siteList(await response.text());
    assert.equal((list.match(/<li>/g) || []).length, 4);
    assert.match(list, /Updated JSON Reef comes from the changed data file/);
    assert.match(list, /Fourth JSON Reef is added without changing the template/);
    assert.doesNotMatch(list, /Gale Reef/);
  } finally {
    if (child && child.exitCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
    await fs.rm(temp, { recursive: true, force: true });
  }
});
