const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { once } = require('node:events');
const http = require('node:http');
const fixture = require('../data/trips.json');

// All writes in this suite use a fresh, isolated test database.
const databaseName = `travlr_m5_test_${process.pid}_${Date.now()}`;
process.env.MONGODB_URI = `mongodb://${process.env.DB_HOST || '127.0.0.1:27017'}/${databaseName}`;
const app = require('../app');
const db = require('../app_api/models/db');
const Trip = require('../app_api/models/travlr');
let server;
let base;

before(async () => {
  await db.ready;
  await Trip.insertMany(fixture);
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
  app.locals.apiBaseUrl = base;
});

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  if (db.connection.readyState === 1 && db.connection.name === databaseName) {
    await db.connection.dropDatabase();
  }
  await db.disconnect();
});

test('GET collection returns the three seeded MongoDB trips as JSON', async () => {
  const response = await fetch(base + '/api/trips');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/json/);
  const trips = await response.json();
  assert.equal(trips.length, fixture.length);
  for (const source of fixture) {
    const actual = trips.find(trip => trip.code === source.code);
    assert.ok(actual._id);
    for (const key of Object.keys(source)) {
      assert.equal(actual[key], key === 'start' ? new Date(source[key]).toISOString() : source[key]);
    }
  }
});

test('GET each trip code returns only the matching trip', async () => {
  for (const source of fixture) {
    const response = await fetch(base + '/api/trips/' + source.code);
    assert.equal(response.status, 200);
    const trips = await response.json();
    assert.equal(trips.length, 1);
    assert.equal(trips[0].code, source.code);
    assert.equal(trips[0].name, source.name);
  }
});

test('missing trip, malformed code, unknown endpoint, and unsupported method return JSON errors', async () => {
  for (const [url, method, status] of [
    ['/api/trips/NOTFOUND', 'GET', 404],
    ['/api/trips/bad%20code', 'GET', 400],
    ['/api/missing', 'GET', 404],
    ['/api/trips', 'POST', 405],
    ['/api/trips/' + fixture[0].code, 'PUT', 405]
  ]) {
    const response = await fetch(base + url, { method });
    assert.equal(response.status, status);
    assert.match(response.headers.get('content-type'), /application\/json/);
    assert.ok((await response.json()).message);
    if (status === 405) assert.match(response.headers.get('allow'), /GET/);
  }
});

test('Travel reflects database changes immediately without changing trips.json or restarting', async () => {
  const original = fixture[0];
  await Trip.updateOne({ code: original.code }, { name: 'Live Database Reef' });
  try {
    const response = await fetch(base + '/travel');
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /Live Database Reef/);
    assert.ok(html.includes(`/api/trips/${original.code}`));
    assert.equal(require('../data/trips.json')[0].name, original.name);
  } finally {
    await Trip.updateOne({ code: original.code }, { name: original.name });
  }
});

test('an empty collection returns 200 and the Travel page explains the empty state', async () => {
  await Trip.deleteMany({});
  try {
    const response = await fetch(base + '/api/trips');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), []);
    const page = await fetch(base + '/travel');
    assert.equal(page.status, 200);
    assert.match(await page.text(), /No trips are currently available/);
  } finally {
    await Trip.insertMany(fixture);
  }
});

test('Travel handles non-array JSON, invalid JSON, HTTP failure, and refused connections', async () => {
  let mode = 0;
  const upstream = http.createServer((req, res) => {
    if (mode === 2) res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(mode === 1 ? 'invalid-json' : JSON.stringify({ message: 'not trip data' }));
  }).listen(0, '127.0.0.1');
  await once(upstream, 'listening');
  app.locals.apiBaseUrl = `http://127.0.0.1:${upstream.address().port}`;
  try {
    for (mode = 0; mode < 3; mode++) {
      const response = await fetch(base + '/travel');
      assert.equal(response.status, 502);
      assert.match(await response.text(), /temporarily unavailable/);
    }
  } finally {
    await new Promise(resolve => upstream.close(resolve));
  }
  try {
    const response = await fetch(base + '/travel');
    assert.equal(response.status, 502);
    assert.match(await response.text(), /temporarily unavailable/);
  } finally {
    app.locals.apiBaseUrl = base;
  }
});

test('a disconnected database produces HTTP 500 JSON instead of hanging', async () => {
  await db.disconnect();
  try {
    for (const suffix of ['', '/' + fixture[0].code]) {
      const response = await fetch(base + '/api/trips' + suffix);
      assert.equal(response.status, 500);
      assert.deepEqual(await response.json(), { message: 'Unable to retrieve trip data.' });
    }
  } finally {
    await db.connect(process.env.MONGODB_URI);
  }
});
