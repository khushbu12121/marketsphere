import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on("connect", () => {
  console.log("✅ Connected to PostgreSQL database");
});

pool.on("error", (error) => {
  console.error("❌ Unexpected PostgreSQL error:", error);
});

export async function testDatabaseConnection() {
  try {
    const result = await pool.query("SELECT NOW()");

    console.log("Database connection successful!");
    console.log("Database time:", result.rows[0].now);

    return true;
  } catch (error) {
    console.error("Database connection failed:", error);
    return false;
  }
}