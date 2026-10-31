const assert = require('node:assert/strict');
const { test } = require('node:test');
const Trip = require('../app_server/models/travlr');
const trips = require('../data/trips.json');

test('all three fixture trips validate and cast start to Date', async () => {
  assert.equal(trips.length, 3);
  for (const trip of trips) {
    const document = new Trip(trip);
    await document.validate();
    assert.ok(document.start instanceof Date);
    assert.equal(document.toJSON().perPerson, trip.perPerson);
  }
});

test('every trip field is required', async () => {
  for (const field of Object.keys(trips[0])) {
    const incomplete = { ...trips[0] };
    delete incomplete[field];
    await assert.rejects(new Trip(incomplete).validate(), error => Boolean(error.errors[field]));
  }
});

test('invalid dates and negative or malformed prices are rejected', async () => {
  await assert.rejects(new Trip({ ...trips[0], start: 'not-a-date' }).validate());
  for (const price of ['-1.00', 'free', '799.999']) {
    await assert.rejects(new Trip({ ...trips[0], perPerson: price }).validate());
  }
});
