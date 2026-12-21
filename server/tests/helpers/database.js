import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll } from "vitest";
import { connectDatabase, disconnectDatabase } from "../../src/config/db.js";

// Gives a test file its own temporary database in memory, so the real one is never used.
// The long timeouts are for the first run, which may download MongoDB and starts slowly.
export function useTestDatabase(...models) {
  let mongo;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });
    await connectDatabase(mongo.getUri());
    await Promise.all(models.map((model) => model.init()));
  }, 300000);

  afterAll(async () => {
    await disconnectDatabase();
    await mongo?.stop();
  });
}
