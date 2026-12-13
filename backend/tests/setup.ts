import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "..");

export function configureTestDatabase(): string {
  dotenv.config({ path: path.resolve(backendRoot, ".env") });

  const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();

  if (!testDatabaseUrl) {
    throw new Error("TEST_DATABASE_URL must be set to run integration tests.");
  }

  let dbName = "";
  try {
    dbName = new URL(testDatabaseUrl).pathname.replace(/^\//, "");
  } catch {
    throw new Error("TEST_DATABASE_URL must be a valid PostgreSQL connection URL.");
  }

  if (dbName.toLowerCase() === "events_dev") {
    throw new Error("Refusing to run integration tests against events_dev.");
  }

  process.env.DATABASE_URL = testDatabaseUrl;
  process.env.DIRECT_URL = testDatabaseUrl;

  return testDatabaseUrl;
}

configureTestDatabase();
