

const http = require('http');

const BASE_URL = 'http://localhost:3000';

function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const jsonBody = JSON.parse(body);
          resolve({ status: res.statusCode, data: jsonBody });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function testAPI() {
  console.log(' Testing Product Inventory API\n');

  try {
    console.log('1. Testing GET /products');
    const allProducts = await makeRequest('GET', '/products');
    console.log(`   Status: ${allProducts.status}`);
    console.log(`   Response:`, JSON.stringify(allProducts.data, null, 2));
    console.log();

    console.log('2. Testing POST /products');
    const newProduct = {
      name: 'Keyboard',
      price: 1500,
      inStock: true
    };
    const createResponse = await makeRequest('POST', '/products', newProduct);
    console.log(`   Status: ${createResponse.status}`);
    console.log(`   Response:`, JSON.stringify(createResponse.data, null, 2));
    const createdProductId = createResponse.data.data?.id;
    console.log();

    console.log('3. Testing GET /products/instock');
    const inStockProducts = await makeRequest('GET', '/products/instock');
    console.log(`   Status: ${inStockProducts.status}`);
    console.log(`   Response:`, JSON.stringify(inStockProducts.data, null, 2));
    console.log();

    if (createdProductId) {
      console.log(`4. Testing PUT /products/${createdProductId}`);
      const updateData = {
        price: 1800,
        inStock: false
      };
      const updateResponse = await makeRequest('PUT', `/products/${createdProductId}`, updateData);
      console.log(`   Status: ${updateResponse.status}`);
      console.log(`   Response:`, JSON.stringify(updateResponse.data, null, 2));
      console.log();

      console.log(`5. Testing DELETE /products/${createdProductId}`);
      const deleteResponse = await makeRequest('DELETE', `/products/${createdProductId}`);
      console.log(`   Status: ${deleteResponse.status}`);
      console.log(`   Response:`, JSON.stringify(deleteResponse.data, null, 2));
      console.log();
    }

    console.log('6. Testing error handling - PUT /products/999');
    const errorResponse = await makeRequest('PUT', '/products/999', { price: 100 });
    console.log(`   Status: ${errorResponse.status}`);
    console.log(`   Response:`, JSON.stringify(errorResponse.data, null, 2));
    console.log();

    console.log('7. Testing validation - POST with invalid data');
    const invalidData = { name: '', price: -100 };
    const validationResponse = await makeRequest('POST', '/products', invalidData);
    console.log(`   Status: ${validationResponse.status}`);
    console.log(`   Response:`, JSON.stringify(validationResponse.data, null, 2));
    console.log();

    console.log(' All tests completed!');

  } catch (error) {
    console.error(' Test failed:', error.message);
  }
}

testAPI();