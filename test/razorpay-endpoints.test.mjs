import http from 'http';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { spawn } from 'child_process';

const TEST_PORT = 3996;
const TEST_KEY_SECRET = 'rzp_sec_test_secret_abc123';
const TEST_KEY_ID = 'rzp_test_homotoz123';

function makeRequest({ method, path, headers = {}, body = null }) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : null;
    const reqHeaders = { ...headers };
    if (postData) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = http.request(
      {
        host: '127.0.0.1',
        port: TEST_PORT,
        path,
        method,
        headers: reqHeaders,
      },
      (res) => {
        let responseBody = '';
        res.on('data', (chunk) => (responseBody += chunk));
        res.on('end', () => {
          let parsed = null;
          try {
            parsed = JSON.parse(responseBody);
          } catch {
            parsed = responseBody;
          }
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: parsed,
            rawBody: responseBody
          });
        });
      }
    );

    req.on('error', reject);
    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

async function runTests() {
  console.log('========================================================');
  console.log('HOMOTOZ RAZORPAY BACKEND ENDPOINTS VERIFICATION SUITE');
  console.log('========================================================');

  const serverPath = path.resolve(process.cwd(), 'dist/server.cjs');
  if (!fs.existsSync(serverPath)) {
    console.error(`FAIL: dist/server.cjs not found. Run npm run build first.`);
    process.exit(1);
  }

  console.log(`Starting server process on port ${TEST_PORT}...`);
  const serverProcess = spawn('node', [serverPath], {
    env: {
      ...process.env,
      PORT: String(TEST_PORT),
      NODE_ENV: 'production',
      HOST: '127.0.0.1',
      RAZORPAY_KEY_ID: TEST_KEY_ID,
      RAZORPAY_KEY_SECRET: TEST_KEY_SECRET
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  serverProcess.stdout.on('data', (d) => process.stdout.write(`[Server] ${d}`));
  serverProcess.stderr.on('data', (d) => process.stderr.write(`[Server err] ${d}`));

  // Wait 2.5s for server startup
  await new Promise((resolve) => setTimeout(resolve, 2500));

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // ---------------------------------------------------------------
    // 1. POST /api/payments/razorpay/create-order without auth token
    // ---------------------------------------------------------------
    console.log('\n--- 1. Testing create-order auth validation ---');
    const noAuthRes = await makeRequest({
      method: 'POST',
      path: '/api/payments/razorpay/create-order',
      body: { homotozOrderId: 'HMTZ-ORD-TEST-001' }
    });
    assert(noAuthRes.statusCode === 401, `create-order without token returns 401 (got ${noAuthRes.statusCode})`);

    const invalidAuthRes = await makeRequest({
      method: 'POST',
      path: '/api/payments/razorpay/create-order',
      headers: { Authorization: 'Bearer invalid-dummy-token' },
      body: { homotozOrderId: 'HMTZ-ORD-TEST-001' }
    });
    assert(invalidAuthRes.statusCode === 401, `create-order with invalid token returns 401 (got ${invalidAuthRes.statusCode})`);

    // ---------------------------------------------------------------
    // 2. POST /api/payments/razorpay/create-order with customer token
    // ---------------------------------------------------------------
    console.log('\n--- 2. Testing create-order with customer ID token ---');
    const validCreateRes = await makeRequest({
      method: 'POST',
      path: '/api/payments/razorpay/create-order',
      headers: { Authorization: 'Bearer DEV_CUSTOMER_TEST_TOKEN' },
      body: { homotozOrderId: 'HMTZ-ORD-TEST-001' }
    });

    assert(validCreateRes.statusCode === 200, `create-order returns 200 OK (got ${validCreateRes.statusCode})`);
    const createData = validCreateRes.body;
    console.log('create-order response:', createData);

    assert(typeof createData.razorpayOrderId === 'string' && createData.razorpayOrderId.length > 0, `razorpayOrderId is present and non-empty string (${createData.razorpayOrderId})`);
    assert(createData.amount === 99900, `amount is exactly 99900 paise (₹999) (got ${createData.amount})`);
    assert(createData.currency === 'INR', `currency is exactly 'INR' (got ${createData.currency})`);
    assert(createData.keyId === TEST_KEY_ID, `keyId matches public key ID (got ${createData.keyId})`);

    // Ensure ONLY the 4 fields are returned
    const returnedKeys = Object.keys(createData).sort();
    const expectedKeys = ['amount', 'currency', 'keyId', 'razorpayOrderId'].sort();
    assert(JSON.stringify(returnedKeys) === JSON.stringify(expectedKeys), `Response returns ONLY the 4 required keys: ${JSON.stringify(returnedKeys)}`);

    // Ensure secret is NEVER returned
    assert(!createData.keySecret && !createData.secret && !validCreateRes.rawBody.includes(TEST_KEY_SECRET), 'NEVER returns key secret');

    // ---------------------------------------------------------------
    // 3. POST /api/payments/razorpay/verify validation
    // ---------------------------------------------------------------
    console.log('\n--- 3. Testing verify endpoint validation ---');
    const missingParamsRes = await makeRequest({
      method: 'POST',
      path: '/api/payments/razorpay/verify',
      body: { razorpay_order_id: 'order_123' }
    });
    assert(missingParamsRes.statusCode === 400, `verify with missing params returns 400 (got ${missingParamsRes.statusCode})`);

    // Test with invalid signature
    const invalidSigRes = await makeRequest({
      method: 'POST',
      path: '/api/payments/razorpay/verify',
      body: {
        razorpay_order_id: createData.razorpayOrderId,
        razorpay_payment_id: 'pay_test_payment_999',
        razorpay_signature: 'invalid_signature_hex_digest_1234567890abcdef',
        homotozOrderId: 'HMTZ-ORD-TEST-001'
      }
    });
    assert(invalidSigRes.statusCode === 400, `verify with invalid signature returns 400 (got ${invalidSigRes.statusCode})`);
    assert(invalidSigRes.body?.verified === false || invalidSigRes.body?.error, 'verify rejects invalid signature');

    // ---------------------------------------------------------------
    // 4. POST /api/payments/razorpay/verify with valid signature
    // ---------------------------------------------------------------
    console.log('\n--- 4. Testing verify with valid HMAC SHA256 signature ---');
    const testPaymentId = 'pay_test_success_999';
    const payloadToSign = `${createData.razorpayOrderId}|${testPaymentId}`;
    const validSignature = crypto
      .createHmac('sha256', TEST_KEY_SECRET)
      .update(payloadToSign)
      .digest('hex');

    const validVerifyRes = await makeRequest({
      method: 'POST',
      path: '/api/payments/razorpay/verify',
      body: {
        razorpay_order_id: createData.razorpayOrderId,
        razorpay_payment_id: testPaymentId,
        razorpay_signature: validSignature,
        homotozOrderId: 'HMTZ-ORD-TEST-001'
      }
    });

    assert(validVerifyRes.statusCode === 200, `verify with valid signature returns 200 OK (got ${validVerifyRes.statusCode})`);
    console.log('verify response:', validVerifyRes.body);
    assert(validVerifyRes.body?.verified === true, 'verify reports verified: true');
    assert(validVerifyRes.body?.paymentStatus === 'Paid', "verify marks paymentStatus: 'Paid'");
    assert(validVerifyRes.body?.razorpayOrderId === createData.razorpayOrderId, 'verify echoes razorpayOrderId');
    assert(validVerifyRes.body?.razorpayPaymentId === testPaymentId, 'verify echoes razorpayPaymentId');
    assert(!validVerifyRes.rawBody.includes(TEST_KEY_SECRET), 'verify response NEVER leaks secret');

    console.log('\n========================================================');
    console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('========================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } finally {
    serverProcess.kill('SIGTERM');
  }
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
