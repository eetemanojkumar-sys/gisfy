const express = require("express");
const { Pool } = require("pg");

const app = express();
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || "database",
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || "gisfy",
  user: process.env.DB_USER || "gisfyuser",
  password: process.env.DB_PASSWORD || "localpassword",
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true } : false
});

app.get("/health", (_req, res) => res.status(200).json({ status: "healthy" }));

app.get("/ready", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.status(200).json({ status: "ready", database: "connected" });
  } catch (_error) {
    res.status(503).json({ status: "not-ready" });
  }
});

app.get("/api", async (_req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS database_time");
    res.json({ message: "GISFY demo API is running", database_time: result.rows[0].database_time });
  } catch (_error) {
    res.status(503).json({ message: "Database is not available" });
  }
});

const port = Number(process.env.PORT || 5000);
app.listen(port, "0.0.0.0", () => console.log(`API listening on port ${port}`));
