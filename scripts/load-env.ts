import { config } from "dotenv";
import { resolve } from "node:path";

/** Load .env.local then .env for CLI scripts (matches Next.js). */
config({ path: resolve(process.cwd(), ".env.local") });
config({ path: resolve(process.cwd(), ".env") });
