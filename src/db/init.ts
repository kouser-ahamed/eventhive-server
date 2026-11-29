import { readFile } from "node:fs/promises";
import { pool } from "../config/db";

const initDatabase = async () => {
  const schema = await readFile(new URL("./schema.sql", import.meta.url), "utf8");
  await pool.query(schema);
  console.log("Database schema created successfully");
};

initDatabase()
  .catch((err) => {
    console.error("Database init failed:", err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
