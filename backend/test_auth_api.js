const axios = require('axios');

async function testAuth() {
    const API = 'http://localhost:5000/api';
    const uniqueEmail = `test_${Date.now()}@example.com`;

    console.log(`\nTesting Signup with email: ${uniqueEmail}`);
    try {
        const signupRes = await axios.post(`${API}/user/signup`, {
            name: 'Test Agent',
            email: uniqueEmail,
            contact: '1234567890',
            password: 'password123',
            gender: 'Male',
            dob: '2000-01-01'
        });
        console.log('✅ Signup Success:', signupRes.data);
    } catch (error) {
        console.log('❌ Signup Failed:', error.response ? error.response.data : error.message);
    }

    console.log('\nTesting Login...');
    try {
        const loginRes = await axios.post(`${API}/user/login`, {
            email: uniqueEmail,
            password: 'password123'
        });
        console.log('✅ Login Success:', loginRes.data);
    } catch (error) {
        console.log('❌ Login Failed:', error.response ? error.response.data : error.message);
    }
}

testAuth();
