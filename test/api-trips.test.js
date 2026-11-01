process.env.JWT_SECRET = require('node:crypto').randomBytes(48).toString('hex');
const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { once } = require('node:events');
const http = require('node:http');
const fixture = require('../data/trips.json');

// All writes in this suite use a fresh, isolated test database.
const databaseName = `travlr_m7_test_${process.pid}_${Date.now()}`;
process.env.MONGODB_URI = `mongodb://${process.env.DB_HOST || '127.0.0.1:27017'}/${databaseName}`;
const app = require('../app');
const db = require('../app_api/models/db');
const Trip = require('../app_api/models/travlr');
const User = require('../app_api/models/user');
let token;
let server;
let base;

before(async () => {
  await db.ready;
  await Trip.init();
  await Trip.insertMany(fixture);
  await User.init();
  const user = new User({email:'admin@example.test',name:'Test Administrator'});
  await user.setPassword('Module7TestOnly!');
  await user.save();
  token = user.generateJWT();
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

test('GET collection returns the seeded MongoDB trips as JSON', async () => {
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
    ['/api/trips', 'PATCH', 405],
    ['/api/trips/' + fixture[0].code, 'POST', 405]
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
      assert.deepEqual(await response.json(), { message: 'Unable to process trip data.' });
    }
  } finally {
    await db.connect(process.env.MONGODB_URI);
  }
});

const request = (method, path, body, headers = {}) => fetch(base + path, {
  method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...headers },
  ...(body === undefined ? {} : { body: JSON.stringify(body) })
});
const sample = () => ({ ...fixture[0], code: 'M6TEST', name: 'Module Six Test Reef',
  start: '2027-03-14', perPerson: '1299.00', description: '<p>A new test package.</p>' });

test('POST, GET, PUT, DELETE persist the full lifecycle and update the customer site', async () => {
  const original = sample();
  let res = await request('POST', '/api/trips', original);
  assert.equal(res.status, 201);
  assert.equal(res.headers.get('location'), '/api/trips/M6TEST');
  const created = await res.json();
  assert.ok(created._id);
  const stored = await Trip.findOne({ code: original.code }).lean();
  assert.equal(stored.name, original.name);
  assert.ok(stored.start instanceof Date);
  assert.equal(stored.perPerson, '1299.00');
  assert.ok((await (await fetch(base + '/travel')).text()).includes(original.name));
  res = await fetch(base + '/api/trips/M6TEST');
  assert.equal((await res.json())[0]._id, created._id);
  const updated = { ...original, name: 'Module Six Updated Reef', perPerson: '1499.00', start: '2027-03-21' };
  res = await request('PUT', '/api/trips/M6TEST', updated);
  assert.equal(res.status, 200);
  const result = await res.json();
  assert.equal(result.name, updated.name);
  assert.equal(result._id, created._id);
  assert.equal((await Trip.findOne({ code: original.code })).perPerson, '1499.00');
  const reread = (await (await fetch(base + '/api/trips/M6TEST')).json())[0];
  assert.equal(reread.start, '2027-03-21T00:00:00.000Z');
  assert.ok((await (await fetch(base + '/travel')).text()).includes(updated.name));
  res = await request('DELETE', '/api/trips/M6TEST');
  assert.equal(res.status, 204);
  assert.equal(await res.text(), '');
  assert.equal(await Trip.countDocuments({ code: original.code }), 0);
  assert.equal((await fetch(base + '/api/trips/M6TEST')).status, 404);
  assert.ok(!(await (await fetch(base + '/travel')).text()).includes(updated.name));
});

test('duplicate codes return 409 and never create a second document', async () => {
  const res = await request('POST', '/api/trips', fixture[0]);
  assert.equal(res.status, 409);
  assert.equal(await Trip.countDocuments({ code: fixture[0].code }), 1);
});

test('POST and PUT reject missing fields, invalid price/date/image, operators, and whitespace', async () => {
  for (const update of [
    { name: '' }, { resort: '   ' }, { perPerson: '-1' }, { start: '2027-02-30' },
    { start: 'not-a-date' }, { image: '../secret.png' }, { name: { $ne: null } },
    { description: '<script>alert(1)</script>' }
  ]) {
    for (const method of ['POST', 'PUT']) {
      const body = { ...fixture[0], ...update };
      const path = method === 'POST' ? '/api/trips' : '/api/trips/' + fixture[0].code;
      const res = await request(method, path, body);
      assert.equal(res.status, 400, method + JSON.stringify(update));
      assert.ok((await res.json()).message);
    }
  }
  assert.equal((await request('POST', '/api/trips', {})).status, 400);
  assert.equal((await request('PUT', '/api/trips/' + fixture[0].code, { name: 'Incomplete' })).status, 400);
  assert.equal((await Trip.findOne({ code: fixture[0].code })).name, fixture[0].name);
});

test('missing targets and attempts to rename identifiers are rejected', async () => {
  assert.equal((await request('PUT', '/api/trips/M6TEST', sample())).status, 404);
  assert.equal((await request('DELETE', '/api/trips/M6TEST')).status, 404);
  assert.equal((await request('PUT', '/api/trips/' + fixture[0].code, sample())).status, 400);
  assert.equal((await request('DELETE', '/api/trips/bad%20code')).status, 400);
});

test('CORS preflight allows local Angular GET, POST, PUT and DELETE', async () => {
  for (const method of ['GET', 'POST', 'PUT', 'DELETE']) {
    const res = await fetch(base + '/api/trips/' + fixture[0].code, { method: 'OPTIONS', headers: {
      Origin: 'http://localhost:4200', 'Access-Control-Request-Method': method,
      'Access-Control-Request-Headers': 'content-type, authorization'
    }});
    assert.equal(res.status, 204);
    assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:4200');
    assert.match(res.headers.get('access-control-allow-headers'), /Authorization/);
    assert.ok(res.headers.get('access-control-allow-methods').includes(method));
  }
  const other = await fetch(base + '/api/trips', { headers: { Origin: 'https://unrelated.example' } });
  assert.equal(other.headers.get('access-control-allow-origin'), null);
});

test('form-encoded Postman data works and stored descriptions exclude unsafe markup', async () => {
  const data = { ...sample(), description: '<p>Safe <strong>reef</strong></p><script>alert(1)</script><img src=x onerror=alert(1)>' };
  const res = await fetch(base + '/api/trips', { method: 'POST', headers: {
    'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Bearer ${token}`
  }, body: new URLSearchParams(data) });
  assert.equal(res.status, 201);
  const created = await res.json();
  assert.equal(created.description, '<p>Safe <strong>reef</strong></p>');
  assert.doesNotMatch(await (await fetch(base + '/travel')).text(), /alert\(1\)|onerror/);
  await request('DELETE', '/api/trips/M6TEST');
});

test('malformed JSON returns 400 JSON with CORS headers', async () => {
  const res = await fetch(base + '/api/trips', { method: 'POST', headers: {
    Origin: 'http://localhost:4200', 'Content-Type': 'application/json'
  }, body: '{broken' });
  assert.equal(res.status, 400);
  assert.match(res.headers.get('content-type'), /application\/json/);
  assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:4200');
    assert.match(res.headers.get('access-control-allow-headers'), /Authorization/);
});
