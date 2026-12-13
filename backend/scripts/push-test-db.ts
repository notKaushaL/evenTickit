import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "..");

dotenv.config({ path: path.resolve(backendRoot, ".env") });

const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();

if (!testDatabaseUrl) {
  console.error("Error: TEST_DATABASE_URL is missing in backend/.env");
  process.exit(1);
}

let dbName = "";
try {
  dbName = new URL(testDatabaseUrl).pathname.replace(/^\//, "");
} catch {
  console.error("Error: TEST_DATABASE_URL is not a valid URL");
  process.exit(1);
}

if (dbName.toLowerCase() === "events_dev") {
  console.error("Error: Refusing to run prisma db push against events_dev");
  process.exit(1);
}

const spawnOptions = {
  cwd: backendRoot,
  stdio: "inherit" as const,
  env: {
    ...process.env,
    DATABASE_URL: testDatabaseUrl,
    DIRECT_URL: testDatabaseUrl,
  },
};

const child =
  process.platform === "win32"
    ? spawn("npx prisma db push", { ...spawnOptions, shell: true })
    : spawn("npx", ["prisma", "db", "push"], { ...spawnOptions, shell: false });

child.on("error", (err) => {
  console.error("Failed to run prisma db push:", err);
  process.exit(1);
});

child.on("exit", (code) => {
  process.exit(code ?? 1);
});
