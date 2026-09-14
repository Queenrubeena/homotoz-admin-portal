import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

const TEST_PORT = 3995;

async function runStaticServingTest() {
  console.log('====================================================');
  console.log('HOMOTOZ CLOUD RUN STATIC ASSET SERVING VERIFICATION');
  console.log('====================================================');

  const distPath = path.resolve(process.cwd(), 'dist');
  const indexPath = path.join(distPath, 'index.html');
  const assetsDir = path.join(distPath, 'assets');

  // 1. Verify dist/index.html exists
  if (!fs.existsSync(indexPath)) {
    console.error(`FAIL: dist/index.html does not exist at ${indexPath}. Run npm run build first.`);
    process.exit(1);
  }
  console.log(`[PASS] dist/index.html exists.`);

  // 2. Parse referenced scripts and stylesheets from dist/index.html
  const indexHtmlContent = fs.readFileSync(indexPath, 'utf-8');
  const scriptMatch = indexHtmlContent.match(/<script[^>]+src=["'](\/assets\/[^"']+)["']/i);
  const cssMatch = indexHtmlContent.match(/<link[^>]+href=["'](\/assets\/[^"']+)["']/i);

  if (!scriptMatch) {
    console.error('FAIL: No script tag referencing /assets/*.js found in dist/index.html');
    process.exit(1);
  }

  const referencedJsUrl = scriptMatch[1];
  const referencedJsFilename = path.basename(referencedJsUrl);
  const referencedJsPath = path.join(assetsDir, referencedJsFilename);

  console.log(`[PASS] Found referenced JS script tag: ${referencedJsUrl}`);

  // 3. Verify referenced JS exists on disk in dist/assets
  if (!fs.existsSync(referencedJsPath)) {
    console.error(`FAIL: Referenced JS file does not exist on disk: ${referencedJsPath}`);
    process.exit(1);
  }
  console.log(`[PASS] Referenced JS file exists on disk: ${referencedJsPath} (${fs.statSync(referencedJsPath).size} bytes)`);

  let referencedCssUrl = null;
  if (cssMatch) {
    referencedCssUrl = cssMatch[1];
    const referencedCssFilename = path.basename(referencedCssUrl);
    const referencedCssPath = path.join(assetsDir, referencedCssFilename);
    if (!fs.existsSync(referencedCssPath)) {
      console.error(`FAIL: Referenced CSS file does not exist on disk: ${referencedCssPath}`);
      process.exit(1);
    }
    console.log(`[PASS] Referenced CSS file exists on disk: ${referencedCssPath} (${fs.statSync(referencedCssPath).size} bytes)`);
  }

  // 4. Start production server bundle (dist/server.cjs)
  const serverPath = path.join(distPath, 'server.cjs');
  if (!fs.existsSync(serverPath)) {
    console.error(`FAIL: Compiled server bundle not found at ${serverPath}. Run npm run build first.`);
    process.exit(1);
  }

  console.log(`\nLaunching production server on port ${TEST_PORT}...`);
  const serverProcess = spawn('node', [serverPath], {
    env: {
      ...process.env,
      PORT: String(TEST_PORT),
      NODE_ENV: 'production',
      HOST: '127.0.0.1',
      APPLET_ID: '', // Emulate standalone Cloud Run production container
      DEFAULT_APP_PORT: ''
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  serverProcess.stdout.on('data', (d) => process.stdout.write(`[Server stdout] ${d}`));
  serverProcess.stderr.on('data', (d) => process.stderr.write(`[Server stderr] ${d}`));

  // Wait 2 seconds for server boot
  await new Promise((resolve) => setTimeout(resolve, 2000));

  function makeRequest(reqPath) {
    return new Promise((resolve, reject) => {
      const req = http.request(
        {
          host: '127.0.0.1',
          port: TEST_PORT,
          path: reqPath,
          method: 'GET'
        },
        (res) => {
          let body = '';
          res.on('data', (chunk) => (body += chunk));
          res.on('end', () => {
            resolve({
              statusCode: res.statusCode,
              headers: res.headers,
              body
            });
          });
        }
      );
      req.on('error', reject);
      req.end();
    });
  }

  const testResults = [];

  try {
    // TEST A: GET / -> 200 text/html
    console.log('\n--> Running Test A: GET /');
    const rootRes = await makeRequest('/');
    const rootStatusPass = rootRes.statusCode === 200;
    const rootTypePass = (rootRes.headers['content-type'] || '').includes('text/html');
    const rootBodyPass = rootRes.body.includes('<div id="root">') && rootRes.body.includes('HOMOTOZ Admin Portal');
    console.log(`    Status: ${rootRes.statusCode} (expected 200)`);
    console.log(`    Content-Type: ${rootRes.headers['content-type']} (expected text/html)`);
    console.log(`    Result: ${rootStatusPass && rootTypePass && rootBodyPass ? 'PASS' : 'FAIL'}`);
    testResults.push({ name: 'GET / -> 200 text/html', pass: rootStatusPass && rootTypePass && rootBodyPass });

    // TEST B: GET referenced /assets/*.js -> 200 application/javascript
    console.log(`\n--> Running Test B: GET ${referencedJsUrl}`);
    const jsRes = await makeRequest(referencedJsUrl);
    const jsStatusPass = jsRes.statusCode === 200;
    const jsTypePass = (jsRes.headers['content-type'] || '').includes('application/javascript');
    const jsBodyPass = !jsRes.body.includes('<!doctype html>') && jsRes.body.length > 500;
    console.log(`    Status: ${jsRes.statusCode} (expected 200)`);
    console.log(`    Content-Type: ${jsRes.headers['content-type']} (expected application/javascript)`);
    console.log(`    Result: ${jsStatusPass && jsTypePass && jsBodyPass ? 'PASS' : 'FAIL'}`);
    testResults.push({ name: `GET ${referencedJsUrl} -> 200 application/javascript`, pass: jsStatusPass && jsTypePass && jsBodyPass });

    // TEST C: GET missing /assets/bad.js -> 404, not HTML
    console.log('\n--> Running Test C: GET /assets/bad.js (Missing Asset)');
    const badJsRes = await makeRequest('/assets/bad.js');
    const badJsStatusPass = badJsRes.statusCode === 404;
    const badJsNotHtml = !badJsRes.body.includes('<!doctype html>') && !(badJsRes.headers['content-type'] || '').includes('text/html');
    console.log(`    Status: ${badJsRes.statusCode} (expected 404)`);
    console.log(`    Content-Type: ${badJsRes.headers['content-type']} (expected text/plain)`);
    console.log(`    Body snippet: ${badJsRes.body.trim()}`);
    console.log(`    Result: ${badJsStatusPass && badJsNotHtml ? 'PASS' : 'FAIL'}`);
    testResults.push({ name: 'GET /assets/bad.js -> 404 (not HTML)', pass: badJsStatusPass && badJsNotHtml });

    // TEST D: GET missing root script /bad.js -> 404, not HTML
    console.log('\n--> Running Test D: GET /bad.js (Missing Root Script)');
    const badRootJs = await makeRequest('/bad.js');
    const badRootJsPass = badRootJs.statusCode === 404 && !badRootJs.body.includes('<!doctype html>');
    console.log(`    Status: ${badRootJs.statusCode} (expected 404)`);
    console.log(`    Result: ${badRootJsPass ? 'PASS' : 'FAIL'}`);
    testResults.push({ name: 'GET /bad.js -> 404 (not HTML)', pass: badRootJsPass });

    // TEST E: GET /orders (Frontend Navigation Route) -> 200 text/html (SPA fallback)
    console.log('\n--> Running Test E: GET /orders (SPA Route)');
    const spaRes = await makeRequest('/orders');
    const spaPass = spaRes.statusCode === 200 && (spaRes.headers['content-type'] || '').includes('text/html');
    console.log(`    Status: ${spaRes.statusCode} (expected 200)`);
    console.log(`    Result: ${spaPass ? 'PASS' : 'FAIL'}`);
    testResults.push({ name: 'GET /orders -> 200 text/html (SPA fallback)', pass: spaPass });

    // TEST F: GET /api/health -> 200 application/json
    console.log('\n--> Running Test F: GET /api/health');
    const apiHealthRes = await makeRequest('/api/health');
    const apiHealthPass = apiHealthRes.statusCode === 200 && (apiHealthRes.headers['content-type'] || '').includes('application/json');
    console.log(`    Status: ${apiHealthRes.statusCode} (expected 200)`);
    console.log(`    Result: ${apiHealthPass ? 'PASS' : 'FAIL'}`);
    testResults.push({ name: 'GET /api/health -> 200 application/json', pass: apiHealthPass });

    // TEST G: GET /api/missing-endpoint -> 404 application/json (Never HTML!)
    console.log('\n--> Running Test G: GET /api/missing-endpoint');
    const apiMissingRes = await makeRequest('/api/missing-endpoint');
    const apiMissingPass = apiMissingRes.statusCode === 404 && (apiMissingRes.headers['content-type'] || '').includes('application/json');
    console.log(`    Status: ${apiMissingRes.statusCode} (expected 404)`);
    console.log(`    Result: ${apiMissingPass ? 'PASS' : 'FAIL'}`);
    testResults.push({ name: 'GET /api/missing-endpoint -> 404 application/json', pass: apiMissingPass });

    serverProcess.kill();

    console.log('\n====================================================');
    console.log('TEST SUMMARY:');
    let allPassed = true;
    for (const t of testResults) {
      console.log(`  ${t.pass ? '✅ PASS' : '❌ FAIL'}: ${t.name}`);
      if (!t.pass) allPassed = false;
    }
    console.log('====================================================');

    if (allPassed) {
      console.log('ALL STATIC SERVING TESTS PASSED CLEANLY.');
      process.exit(0);
    } else {
      console.error('ONE OR MORE TESTS FAILED.');
      process.exit(1);
    }
  } catch (err) {
    console.error('Test run failed with error:', err);
    serverProcess.kill();
    process.exit(1);
  }
}

runStaticServingTest();
