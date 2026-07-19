const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');

const DB_PATH = './prescription.db';
const db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READWRITE, (err) => {
    if (err) console.error(err);
});

db.all(`SELECT id, name, email, type, license_id, status FROM users`, [], (err, rows) => {
    if (err) throw err;
    fs.writeFileSync('users_dump.json', JSON.stringify(rows, null, 2));
    db.close();
});
