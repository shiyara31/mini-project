const axios = require('axios');

const createAdmin = async () => {
    try {
        const adminData = {
            username: 'admin',
            password: 'admin123'
        };

        console.log('Creating admin user...');

        const response = await axios.post('http://localhost:5000/api/admin/create', adminData);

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

createAdmin();
