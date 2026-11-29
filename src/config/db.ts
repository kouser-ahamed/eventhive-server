import { Pool } from "pg";
import { env } from "./env";

export const pool = new Pool({ connectionString: env.DATABASE_URL });

// Neon closes idle connections; without this listener the error crashes the process
pool.on("error", (err) => {
  console.error("Idle client error", err);
});
