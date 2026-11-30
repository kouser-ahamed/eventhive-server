import type { PoolClient } from "pg";
import { pool } from "../config/db";

// Runs work inside BEGIN ... COMMIT on one client.
// Any error rolls back, and the client is always released to the pool.
export const withTransaction = async <T>(work: (client: PoolClient) => Promise<T>) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};
