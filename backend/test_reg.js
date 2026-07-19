const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const testRegistration = async () => {
    try {
        const form = new FormData();
        form.append('name', 'Dr. API Test');
        form.append('email', 'dr.api@test.com');
        form.append('password', 'password123');
        form.append('type', 'doctor');
        form.append('licenseId', 'API-LIC-001');
        form.append('phone', '5550001234');
        form.append('address', '123 API St');

        // Adjust path to where dummy_cert.pdf is located (project root)
        const certPath = path.join(__dirname, '../dummy_cert.pdf');
        if (!fs.existsSync(certPath)) {
            console.error('Certificate file not found at:', certPath);
            process.exit(1);
        }
        form.append('certificate', fs.createReadStream(certPath));

        console.log('Sending registration request...');

        const response = await axios.post('http://localhost:5000/api/users/register', form, {
            headers: {
                ...form.getHeaders()
            }
        });

        console.log('Response Status:', response.status);
        console.log('Response Data:', response.data);

    } catch (error) {
        if (error.response) {
            console.error('Error Status:', error.response.status);
            console.error('Error Data:', error.response.data);
        } else {
            console.error('Error:', error.message);
        }
    }
};

testRegistration();
