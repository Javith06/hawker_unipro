require("dotenv").config();
const sql = require("mssql");

const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT),
  database: process.env.DB_NAME,

  options: {
    encrypt: false,
    trustServerCertificate: true,
  },

  pool: {
    max: 50,
    min: 5,
    idleTimeoutMillis: 30000,
  },
};

let globalPool = null;

async function connectDB() {
  try {
    if (globalPool) {
      console.log("Using existing connection pool");
      return globalPool;
    }
    console.log("Connecting to SQL Server...");
    console.log("Server:", dbConfig.server);
    console.log("Database:", dbConfig.database);

    const pool = await sql.connect(dbConfig);
    globalPool = pool;
    console.log("Connected to SQL Server");

    const result = await pool.request().query("SELECT GETDATE() as time");
    console.log("DB Time:", result.recordset[0].time);
    return pool;
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exit(1);
  }
}

function getPool() {
  if (!globalPool) {
    // Changed from 'pool' to 'globalPool'
    throw new Error("Database not connected. Call connectDB() first.");
  }
  return globalPool; // Changed from 'pool' to 'globalPool'
}

// Initialize connection when module loads
connectDB().catch((err) => console.error("Initial connection failed:", err));

module.exports = {
  sql,
  connectDB,
  getPool,
};
