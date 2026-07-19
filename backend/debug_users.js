const { db, initializeDatabase } = require('./config/database');

initializeDatabase().then(() => {
    db.all('SELECT id, name, email, type, license_id, status, password FROM users', [], (err, rows) => {
        if (err) {
            console.error('Error fetching users:', err);
            process.exit(1);
        }
        console.log('--- Users in Database ---');
        console.log(JSON.stringify(rows, null, 2));
        console.log('-------------------------');
        process.exit(0);
    });
}).catch(err => {
    console.error('Failed to init db:', err);
});
