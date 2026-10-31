const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const mongoose = require('../app_server/models/db');
const Trip = require('../app_server/models/travlr');
const readTrips = require('../app_server/models/readTrips');

async function verify() {
  const expected = JSON.parse(await fs.readFile(path.join(__dirname, '..', 'data', 'trips.json'), 'utf8'));
  const actual = await readTrips();
  assert.equal(actual.length, expected.length, 'Database must contain every seed trip.');
  for (const fixture of expected) {
    const stored = actual.find(trip => trip.code === fixture.code);
    assert.ok(stored, `Missing trip ${fixture.code}`);
    assert.ok(stored._id instanceof mongoose.Types.ObjectId, 'MongoDB generated an ObjectId.');
    assert.ok(stored.start instanceof Date, 'start is stored as a Date, not a string.');
    for (const [key, value] of Object.entries(fixture)) {
      assert.equal(key === 'start' ? stored.start.toISOString() : stored[key],
        key === 'start' ? new Date(value).toISOString() : value, `${fixture.code}.${key}`);
    }
    await new Trip(stored).validate();
  }
  const json = JSON.parse(JSON.stringify(actual));
  assert.equal(json.length, expected.length);
  for (const trip of json) {
    assert.match(trip._id, /^[a-f0-9]{24}$/);
    assert.match(trip.start, /^\d{4}-\d{2}-\d{2}T.*Z$/);
  }
  const indexes = await Trip.collection.indexes();
  for (const key of ['code', 'name']) {
    assert.ok(indexes.some(index => index.key[key] === 1), `Missing ${key} index`);
  }
  const types = await Trip.aggregate([
    { $project: { code: 1, startType: { $type: '$start' }, priceType: { $type: '$perPerson' } } }
  ]);
  for (const trip of types) {
    assert.equal(trip.startType, 'date');
    assert.equal(trip.priceType, 'string');
  }
  console.log(JSON.stringify({
    result: 'PASS', database: mongoose.connection.name, collection: Trip.collection.name,
    count: actual.length, codes: actual.map(trip => trip.code),
    checks: ['All seed fields match', 'BSON Date and ObjectId types', 'Required schema validation',
      'JSON serialization and ISO dates', 'code and name indexes'], types
  }, null, 2));
}

verify().catch(error => {
  console.error(`Database verification failed: ${error.message}`);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
