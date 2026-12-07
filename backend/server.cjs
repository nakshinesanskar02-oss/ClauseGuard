const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
require("dotenv").config();

const app = express();
const PORT = Number(process.env.PORT || 5001);

const DB_HOST = process.env.DB_HOST || "localhost";
const DB_PORT = Number(process.env.DB_PORT || 3306);
const DB_USER = process.env.DB_USER || "root";
const DB_PASSWORD = process.env.DB_PASSWORD || "";
const DB_NAME = process.env.DB_NAME || "clauseguard_db";

const DEFAULT_ADMIN_EMAIL = String(
  process.env.ADMIN_EMAIL || "admin@clauseguard.local"
)
  .trim()
  .toLowerCase();
const DEFAULT_ADMIN_PASSWORD = String(
  process.env.ADMIN_PASSWORD || "Admin@123"
);
const DEFAULT_ADMIN_NAME = String(
  process.env.ADMIN_NAME || "System Admin"
).trim();

app.use(cors());
app.use(express.json({ limit: "15mb" }));

let pool;

function safeJsonArray(value) {
  if (Array.isArray(value)) return value.map(String);
  if (!value) return [];
  try {
    const parsed = JSON.parse(String(value));
    return Array.isArray(parsed) ? parsed.map(String) : [String(value)];
  } catch {
    return String(value)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
}

function formatSessionRow(row) {
  const hasLogout = Boolean(row.logout_time);
  return {
    id: String(row.session_token || row.id),
    userName: row.user_name || "User",
    email: row.email || "",
    role: row.role === "admin" ? "admin" : "user",
    status: hasLogout || row.status === "Logged Out" ? "Logged Out" : "Active",
    loginTime: row.login_time
      ? new Date(row.login_time).toLocaleTimeString()
      : "Just now",
    logoutTime: hasLogout
      ? new Date(row.logout_time).toLocaleTimeString()
      : "—",
    featuresUsed: safeJsonArray(row.features_used),
  };
}

async function initDatabase() {
  const bootstrapConn = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    allowPublicKeyRetrieval: true,
  });

  await bootstrapConn.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await bootstrapConn.end();

  pool = mysql.createPool({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    allowPublicKeyRetrieval: true,
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(160) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS scan_history (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_email VARCHAR(160) NOT NULL,
      title VARCHAR(255) NOT NULL,
      category VARCHAR(160) NOT NULL,
      good_pct INT NOT NULL DEFAULT 50,
      risky_pct INT NOT NULL DEFAULT 50,
      authenticity VARCHAR(255) NOT NULL,
      summary_en TEXT NOT NULL,
      summary_hi TEXT NOT NULL,
      good_clauses_json LONGTEXT,
      risky_terms_json LONGTEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS session_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      session_token VARCHAR(120) NOT NULL UNIQUE,
      user_name VARCHAR(120) NOT NULL,
      email VARCHAR(160) NOT NULL,
      role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
      status VARCHAR(40) NOT NULL DEFAULT 'Active',
      features_used LONGTEXT,
      login_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      logout_time DATETIME NULL
    )
  `);

  const [existingAdmins] = await pool.query(
    "SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1",
    [DEFAULT_ADMIN_EMAIL]
  );

  const adminHash = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, 10);
  if (existingAdmins.length === 0) {
    await pool.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
      [DEFAULT_ADMIN_NAME, DEFAULT_ADMIN_EMAIL, adminHash]
    );
  } else {
    await pool.query(
      "UPDATE users SET name = ?, password_hash = ?, role = 'admin' WHERE LOWER(email) = ?",
      [DEFAULT_ADMIN_NAME, adminHash, DEFAULT_ADMIN_EMAIL]
    );
  }
}

async function createSessionLog(user) {
  const sessionToken = crypto.randomUUID();
  const initialFeatures =
    user.role === "admin"
      ? ["Admin Session Monitor"]
      : ["Contract / Text Scanner", "English & Hindi Summary"];

  await pool.query(
    `INSERT INTO session_logs (session_token, user_name, email, role, status, features_used, login_time)
     VALUES (?, ?, ?, ?, 'Active', ?, NOW())`,
    [
      sessionToken,
      user.name,
      user.email,
      user.role,
      JSON.stringify(initialFeatures),
    ]
  );

  return sessionToken;
}

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, database: DB_NAME, port: PORT });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/auth/signup", async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!name || !email || !password) {
      return res.status(400).json({
        ok: false,
        message: "Name, email, and password are required.",
      });
    }

    const [existing] = await pool.query(
      "SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1",
      [email]
    );
    if (existing.length > 0) {
      return res.status(409).json({
        ok: false,
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await pool.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'user')",
      [name, email, passwordHash]
    );

    const userObj = { name, email, role: "user" };
    const sessionToken = await createSessionLog(userObj);

    return res.status(201).json({
      ok: true,
      sessionToken,
      user: userObj,
    });
  } catch (err) {
    console.error("Signup error:", err);
    return res.status(500).json({ ok: false, message: "Signup failed." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!email || !password) {
      return res.status(400).json({
        ok: false,
        message: "Email and password are required.",
      });
    }

    const [rows] = await pool.query(
      "SELECT id, name, email, password_hash, role FROM users WHERE LOWER(email) = ? LIMIT 1",
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        ok: false,
        message: "Invalid email or password.",
      });
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({
        ok: false,
        message: "Invalid email or password.",
      });
    }

    const userObj = {
      name: user.name,
      email: user.email,
      role: user.role === "admin" ? "admin" : "user",
    };
    const sessionToken = await createSessionLog(userObj);

    return res.json({
      ok: true,
      sessionToken,
      user: userObj,
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ ok: false, message: "Login failed." });
  }
});

app.post("/api/auth/admin/login", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!email || !password) {
      return res.status(400).json({
        ok: false,
        message: "Admin email and password are required.",
      });
    }

    const [rows] = await pool.query(
      "SELECT id, name, email, password_hash, role FROM users WHERE LOWER(email) = ? AND role = 'admin' LIMIT 1",
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        ok: false,
        message: "Invalid admin credentials.",
      });
    }

    const admin = rows[0];
    const valid = await bcrypt.compare(password, admin.password_hash);
    if (!valid) {
      return res.status(401).json({
        ok: false,
        message: "Invalid admin credentials.",
      });
    }

    const userObj = {
      name: admin.name,
      email: admin.email,
      role: "admin",
    };
    const sessionToken = await createSessionLog(userObj);

    return res.json({
      ok: true,
      sessionToken,
      user: userObj,
    });
  } catch (err) {
    console.error("Admin login error:", err);
    return res.status(500).json({ ok: false, message: "Admin login failed." });
  }
});

app.post("/api/sessions/feature", async (req, res) => {
  try {
    const token = String(
      req.body?.sessionToken || req.body?.sessionId || ""
    ).trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const featureName = String(req.body?.featureName || "").trim();

    if (!featureName) {
      return res.json({ ok: true });
    }

    let targetRows = [];
    if (token) {
      const [rows] = await pool.query(
        "SELECT id, features_used FROM session_logs WHERE session_token = ? LIMIT 1",
        [token]
      );
      targetRows = rows;
    }

    if (targetRows.length === 0 && email) {
      const [rows] = await pool.query(
        "SELECT id, features_used FROM session_logs WHERE LOWER(email) = ? ORDER BY id DESC LIMIT 1",
        [email]
      );
      targetRows = rows;
    }

    if (targetRows.length > 0) {
      const row = targetRows[0];
      const currentFeatures = safeJsonArray(row.features_used);
      if (!currentFeatures.includes(featureName)) {
        currentFeatures.push(featureName);
        await pool.query(
          "UPDATE session_logs SET features_used = ? WHERE id = ?",
          [JSON.stringify(currentFeatures), row.id]
        );
      }
    }

    return res.json({ ok: true });
  } catch (err) {
    console.error("Feature log error:", err);
    return res.status(500).json({ ok: false });
  }
});

app.post("/api/auth/logout", async (req, res) => {
  try {
    const token = String(
      req.body?.sessionToken || req.body?.sessionId || ""
    ).trim();
    const email = String(req.body?.email || "").trim().toLowerCase();

    if (token) {
      const [result] = await pool.query(
        "UPDATE session_logs SET status = 'Logged Out', logout_time = NOW() WHERE session_token = ?",
        [token]
      );
      if (result.affectedRows > 0) {
        return res.json({ ok: true });
      }
    }

    if (email) {
      await pool.query(
        "UPDATE session_logs SET status = 'Logged Out', logout_time = NOW() WHERE LOWER(email) = ? AND logout_time IS NULL ORDER BY id DESC LIMIT 1",
        [email]
      );
    }

    return res.json({ ok: true });
  } catch (err) {
    console.error("Logout error:", err);
    return res.status(500).json({ ok: false });
  }
});

app.get("/api/admin/sessions", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, session_token, user_name, email, role, status, features_used, login_time, logout_time
       FROM session_logs
       ORDER BY id DESC
       LIMIT 1000`
    );

    return res.json({
      ok: true,
      sessions: rows.map(formatSessionRow),
    });
  } catch (err) {
    console.error("Fetch sessions error:", err);
    return res.status(500).json({ ok: false, sessions: [] });
  }
});

app.get("/api/scans", async (req, res) => {
  try {
    const email = String(req.query?.email || "").trim().toLowerCase();
    if (!email) {
      return res.json({ ok: true, scans: [] });
    }

    const [rows] = await pool.query(
      `SELECT id, title, category, good_pct, risky_pct, authenticity, summary_en, summary_hi, good_clauses_json, risky_terms_json, created_at
       FROM scan_history
       WHERE LOWER(user_email) = ?
       ORDER BY id DESC
       LIMIT 1000`,
      [email]
    );

    const scans = rows.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      goodPct: r.good_pct,
      riskyPct: r.risky_pct,
      authenticity: r.authenticity,
      summaryEn: r.summary_en,
      summaryHi: r.summary_hi,
      goodClauses: safeJsonArray(r.good_clauses_json),
      riskyTerms: safeJsonArray(r.risky_terms_json),
      timestamp: r.created_at
        ? new Date(r.created_at).toLocaleTimeString()
        : "Just now",
    }));

    return res.json({ ok: true, scans });
  } catch (err) {
    console.error("Get scans error:", err);
    return res.status(500).json({ ok: false, scans: [] });
  }
});

app.post("/api/scans", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const scan = req.body?.scan || {};

    if (!email || !scan.title) {
      return res.status(400).json({ ok: false, message: "Missing scan payload." });
    }

    const [result] = await pool.query(
      `INSERT INTO scan_history
        (user_email, title, category, good_pct, risky_pct, authenticity, summary_en, summary_hi, good_clauses_json, risky_terms_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        email,
        String(scan.title),
        String(scan.category || "General Document"),
        Number(scan.goodPct ?? 50),
        Number(scan.riskyPct ?? 50),
        String(scan.authenticity || "Standard"),
        String(scan.summaryEn || ""),
        String(scan.summaryHi || ""),
        JSON.stringify(Array.isArray(scan.goodClauses) ? scan.goodClauses : []),
        JSON.stringify(Array.isArray(scan.riskyTerms) ? scan.riskyTerms : []),
      ]
    );

    return res.status(201).json({ ok: true, id: result.insertId });
  } catch (err) {
    console.error("Save scan error:", err);
    return res.status(500).json({ ok: false });
  }
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`ClauseGuard backend running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to initialize database:", err);
    process.exit(1);
  });