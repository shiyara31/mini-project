const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const API_URL = 'http://localhost:5000/api';
const DB_PATH = './prescription.db';

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const testAuthFlow = async () => {
    const timestamp = Date.now();
    const user = {
        name: `Pharmacy Test ${timestamp}`,
        email: `pharmacy.${timestamp}@test.com`,
        password: 'password123', // Keeping it simple
        type: 'pharmacy',
        licenseId: `PH-${timestamp}`,
        phone: '1234567890',
        address: 'Test Pharmacy Address'
    };

    console.log(`--- Starting Auth Flow Test for ${user.email} ---`);

    // 1. Register
    try {
        console.log('1. Registering...');
        const form = new FormData();
        Object.keys(user).forEach(key => form.append(key, user[key]));

        // Use a dummy file for certificate
        const certPath = path.join(__dirname, 'dummy_cert.pdf');
        if (!fs.existsSync(certPath)) {
            fs.writeFileSync(certPath, 'dummy certificate content');
        }
        form.append('certificate', fs.createReadStream(certPath));

        const regRes = await axios.post(`${API_URL}/users/register`, form, {
            headers: form.getHeaders()
        });
        console.log('   Registration successful:', regRes.data.message);

        // Get the User ID from response or DB
        // The response currently returns data object with ID
        const userId = regRes.data.data.id;
        console.log('   User ID:', userId);

        // 2. Approve User (Simulate Admin or Direct DB update)
        console.log('2. Approving user (DB direct update)...');
        const db = new sqlite3.Database(DB_PATH);
        await new Promise((resolve, reject) => {
            db.run(`UPDATE users SET status = 'verified' WHERE id = ?`, [userId], (err) => {
                if (err) reject(err);
                else resolve();
            });
        });
        db.close();
        console.log('   User approved via DB.');

        // 3. Login
        console.log('3. Logging in...');
        const loginRes = await axios.post(`${API_URL}/users/login`, {
            email: user.email,
            password: user.password,
            type: user.type
        });

        if (loginRes.data.success) {
            console.log('   Login SUCCESS! Token received.');
            console.log('   Role:', loginRes.data.data.user.type);
        } else {
            console.error('   Login FAILED:', loginRes.data);
        }

    } catch (error) {
        console.error('--- Test FAILED ---');
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Data:', error.response.data);
        } else {
            console.error(error.message);
        }
    }
};

testAuthFlow();
