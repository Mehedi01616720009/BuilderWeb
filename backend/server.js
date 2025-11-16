const express = require("express");
const cors = require("cors");
const pkg = require("pg");
const dotenv = require("dotenv");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

dotenv.config();

const { Pool } = pkg;
const app = express();

app.use(cors());
app.use(express.json());

const pool = new Pool({
    user: process.env.DB_USER || "postgres",
    host: process.env.DB_HOST || "localhost",
    database: process.env.DB_NAME || "folify",
    password: process.env.DB_PASSWORD || "password",
    port: process.env.DB_PORT || 5432,
});

// Initialize database
const initDB = async () => {
    try {
        // Main tables
        await pool.query(`
      CREATE TABLE IF NOT EXISTS clients (
        id SERIAL PRIMARY KEY,
        firebase_uid TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        name TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS subscriptions (
        id SERIAL PRIMARY KEY,
        client_id INTEGER REFERENCES clients(id),
        status TEXT DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP,
        is_active BOOLEAN DEFAULT true
      );

      CREATE TABLE IF NOT EXISTS websites (
        id SERIAL PRIMARY KEY,
        client_id INTEGER REFERENCES clients(id),
        subdomain TEXT UNIQUE NOT NULL,
        site_name TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        is_active BOOLEAN DEFAULT true
      );
    `);
        console.log("Database initialized");
    } catch (error) {
        console.error("Database initialization error:", error);
    }
};

// Middleware to verify Firebase token (simplified)
const verifyToken = async (req, res, next) => {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
        return res.status(401).json({ error: "No token provided" });
    }

    // In real app, verify Firebase token here
    // For demo, we'll just decode a simple JWT
    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || "demo-secret"
        );
        req.user = decoded;
        next();
    } catch (error) {
        res.status(401).json({ error: "Invalid token" });
    }
};

// Routes

// Create client (after Firebase login)
app.post("/api/clients", async (req, res) => {
    try {
        const { firebase_uid, email, name } = req.body;

        const result = await pool.query(
            "INSERT INTO clients (firebase_uid, email, name) VALUES ($1, $2, $3) RETURNING *",
            [firebase_uid, email, name]
        );

        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create subscription (dummy payment)
app.post("/api/subscriptions", async (req, res) => {
    try {
        const { client_id } = req.body;
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30); // 30 days from now

        const result = await pool.query(
            "INSERT INTO subscriptions (client_id, expires_at) VALUES ($1, $2) RETURNING *",
            [client_id, expiresAt]
        );

        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create website
app.post("/api/websites", async (req, res) => {
    try {
        const { client_id, subdomain, site_name } = req.body;

        // Create website record
        const websiteResult = await pool.query(
            "INSERT INTO websites (client_id, subdomain, site_name) VALUES ($1, $2, $3) RETURNING *",
            [client_id, subdomain, site_name]
        );

        // Create tenant-specific users table
        const tenantTableName = `${subdomain.replace(
            /[^a-zA-Z0-9]/g,
            "_"
        )}_users`;
        await pool.query(`
            CREATE TABLE IF NOT EXISTS ${tenantTableName} (
                id SERIAL PRIMARY KEY,
                name TEXT,
                email TEXT UNIQUE,
                role TEXT DEFAULT 'user',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Add client as SuperAdmin
        const client = await pool.query("SELECT * FROM clients WHERE id = $1", [
            client_id,
        ]);
        await pool.query(
            `INSERT INTO ${tenantTableName} (name, email, role) VALUES ($1, $2, $3)`,
            [client.rows[0].name, client.rows[0].email, "SuperAdmin"]
        );

        res.json({
            ...websiteResult.rows[0],
            url: `https://${subdomain}.folify.site`,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get client dashboard data
app.get("/api/clients/:id/dashboard", async (req, res) => {
    try {
        const clientId = req.params.id;

        const websites = await pool.query(
            "SELECT * FROM websites WHERE client_id = $1",
            [clientId]
        );

        const subscription = await pool.query(
            "SELECT * FROM subscriptions WHERE client_id = $1 AND is_active = true ORDER BY created_at DESC LIMIT 1",
            [clientId]
        );

        res.json({
            websites: websites.rows,
            subscription: subscription.rows[0] || null,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get website data for subdomain
app.get("/api/websites/:subdomain", async (req, res) => {
    try {
        const { subdomain } = req.params;

        const websiteResult = await pool.query(
            `SELECT w.*, s.expires_at, s.status 
       FROM websites w 
       LEFT JOIN subscriptions s ON w.client_id = s.client_id AND s.is_active = true
       WHERE w.subdomain = $1`,
            [subdomain]
        );

        if (websiteResult.rows.length === 0) {
            return res.status(404).json({ error: "Website not found" });
        }

        const website = websiteResult.rows[0];

        // Check if subscription is expired
        const now = new Date();
        const expiresAt = new Date(website.expires_at);
        const daysUntilExpiry = Math.ceil(
            (expiresAt - now) / (1000 * 60 * 60 * 24)
        );

        res.json({
            ...website,
            days_until_expiry: daysUntilExpiry,
            is_active: website.is_active && daysUntilExpiry > -3, // Allow 3 days grace period
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const PORT = process.env.PORT || 2000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    initDB();
});
