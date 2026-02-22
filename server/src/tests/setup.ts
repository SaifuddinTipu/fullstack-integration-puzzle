import mongoose from "mongoose";

// Use Docker MongoDB with a dedicated test database so we don't pollute
// the development data. The DB is dropped after each test suite.
const TEST_MONGO_URI =
  process.env.TEST_MONGO_URI ||
  "mongodb://root:root@localhost:27017/ara_assessment_test?authSource=admin";

export async function setupTestDb() {
  await mongoose.connect(TEST_MONGO_URI);
}

export async function teardownTestDb() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}

export async function clearCollections() {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
}
