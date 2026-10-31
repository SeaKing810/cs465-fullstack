const mongoose = require('./db');
const Trip = require('./travlr');

// Mongoose returns plain objects ready for a future Express res.json() response.
async function readTrips() {
  await mongoose.ready;
  return Trip.find({}).sort({ code: 1 }).lean().exec();
}

async function main() {
  try {
    console.log(JSON.stringify(await readTrips(), null, 2));
  } catch (error) {
    console.error(`Trip retrieval failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});

module.exports = readTrips;
