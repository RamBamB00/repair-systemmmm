const fetch = require('node-fetch'); // Wait, node-fetch might not be installed. I'll use http/https.
const http = require('http');

function testApi() {
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/equipment',
    method: 'GET',
    headers: {
      'Authorization': 'Bearer ' + 'TOKEN_HERE' // I don't have a token.
    }
  };
  // ...
}
