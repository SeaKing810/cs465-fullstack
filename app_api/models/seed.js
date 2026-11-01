const fs = require('node:fs/promises');
const path = require('node:path');
const mongoose = require('./db');
const Trip = require('./travlr');

async function seedDB() {
  const file = path.join(__dirname, '..', '..', 'data', 'trips.json');
  const trips = JSON.parse(await fs.readFile(file, 'utf8'));
  if (!Array.isArray(trips) || trips.length === 0) {
    throw new Error('trips.json must contain a nonempty array.');
  }
  // Check every record before replacing the development collection.
  await Promise.all(trips.map(trip => new Trip(trip).validate()));
  if (new Set(trips.map(trip => trip.code.trim())).size !== trips.length) {
    throw new Error('Seed trip codes must be distinct.');
  }
  await mongoose.ready;
  await Trip.init();
  await Trip.deleteMany({});
  const inserted = await Trip.insertMany(trips);
  console.log(`Seeded ${inserted.length} trips into ${mongoose.connection.name}.trips.`);
}

async function main() {
  try {
    await seedDB();
  } catch (error) {
    console.error(`Seeding failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});

module.exports = seedDB;
