const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = process.env.DB_PATH || './prescription.db';

// Create database connection
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('✅ Connected to SQLite database');
  }
});

// Initialize database tables
const initializeDatabase = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Users table
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          type TEXT NOT NULL CHECK(type IN ('doctor', 'pharmacy')),
          license_id TEXT UNIQUE NOT NULL,
          phone TEXT NOT NULL,
          address TEXT NOT NULL,
          status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'verified', 'rejected')),
          block_hash TEXT,
          certificate_path TEXT,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `, (err) => {
        if (err) reject(err);
      });

      // Prescriptions table
      db.run(`
        CREATE TABLE IF NOT EXISTS prescriptions (
          id TEXT PRIMARY KEY,
          qr_code TEXT UNIQUE NOT NULL,
          doctor_id TEXT NOT NULL,
          doctor_name TEXT NOT NULL,
          patient_name TEXT NOT NULL,
          patient_age INTEGER NOT NULL,
          patient_phone TEXT NOT NULL,
          medicines TEXT NOT NULL,
          validity_days INTEGER NOT NULL,
          usage_limit INTEGER NOT NULL,
          remaining_uses INTEGER NOT NULL,
          notes TEXT,
          status TEXT DEFAULT 'active' CHECK(status IN ('active', 'expired', 'exhausted')),
          block_hash TEXT,
          created_at INTEGER NOT NULL,
          expires_at INTEGER NOT NULL,
          FOREIGN KEY (doctor_id) REFERENCES users(id)
        )
      `, (err) => {
        if (err) reject(err);
      });

      // Prescription usage history
      db.run(`
        CREATE TABLE IF NOT EXISTS prescription_usage (
          id TEXT PRIMARY KEY,
          prescription_id TEXT NOT NULL,
          pharmacy_id TEXT NOT NULL,
          pharmacy_name TEXT NOT NULL,
          dispensed_at INTEGER NOT NULL,
          FOREIGN KEY (prescription_id) REFERENCES prescriptions(id),
          FOREIGN KEY (pharmacy_id) REFERENCES users(id)
        )
      `, (err) => {
        if (err) reject(err);
      });

      // Admin users table
      db.run(`
        CREATE TABLE IF NOT EXISTS admins (
          id TEXT PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          created_at INTEGER NOT NULL
        )
      `, (err) => {
        if (err) {
          reject(err);
        } else {
          console.log('✅ Database tables initialized');
          resolve();
        }
      });
    });
  });
};

module.exports = {
  db,
  initializeDatabase
};