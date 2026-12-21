const assert = require('node:assert/strict');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const userCredentials = {
  'X-Login': 'user1',
  'X-Password': 'password123',
};
const adminCredentials = {
  'X-Login': 'admin1',
  'X-Password': 'password123',
};

async function request(path, options = {}) {
  const headers = { ...(options.credentials ?? {}) };
  const fetchOptions = { method: options.method ?? 'GET', headers };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    fetchOptions.body = JSON.stringify(options.body);
  }

  return fetch(`${BASE_URL}${path}`, fetchOptions);
}

async function expectStatus(label, response, expectedStatus) {
  assert.equal(response.status, expectedStatus, `${label}: expected HTTP ${expectedStatus}`);
  console.log(`✓ ${label}: ${response.status}`);
}

async function runTests() {
  console.log(`Running API checks against ${BASE_URL}`);

  const root = await request('/');
  await expectStatus('Public root route', root, 200);
  assert.match(await root.text(), /server is running/i);

  const unauthenticatedDocuments = await request('/documents');
  await expectStatus('GET documents without credentials', unauthenticatedDocuments, 401);

  const userDocuments = await request('/documents', { credentials: userCredentials });
  await expectStatus('GET documents as user', userDocuments, 200);
  const initialDocuments = await userDocuments.json();
  assert.equal(initialDocuments.length, 2);

  const userEmployees = await request('/employees', { credentials: userCredentials });
  await expectStatus('GET employees as user', userEmployees, 403);

  const adminEmployees = await request('/employees', { credentials: adminCredentials });
  await expectStatus('GET employees as admin', adminEmployees, 200);
  assert.equal((await adminEmployees.json()).length, 2);

  const createdResponse = await request('/documents', {
    method: 'POST',
    credentials: userCredentials,
    body: { title: 'Test Doc', content: 'Created by the test client.' },
  });
  await expectStatus('POST valid document', createdResponse, 201);
  const createdDocument = await createdResponse.json();
  assert.ok(Number.isInteger(createdDocument.id));

  const invalidCreate = await request('/documents', {
    method: 'POST',
    credentials: userCredentials,
    body: { content: 'Missing title.' },
  });
  await expectStatus('POST document without title', invalidCreate, 400);

  const deleteCreated = await request(`/documents/${createdDocument.id}`, {
    method: 'DELETE',
    credentials: userCredentials,
  });
  await expectStatus('DELETE created document', deleteCreated, 204);
  assert.equal(await deleteCreated.text(), '');

  const deleteMissing = await request('/documents/999999', {
    method: 'DELETE',
    credentials: userCredentials,
  });
  await expectStatus('DELETE unknown document', deleteMissing, 404);

  const unknownRoute = await request('/non-existent');
  await expectStatus('GET unknown route', unknownRoute, 404);

  console.log('All API checks passed.');
}

runTests().catch((error) => {
  console.error('API checks failed:', error.message);
  if (error.cause) {
    console.error('Connection detail:', error.cause.message);
  }
  console.error('Start the server in another terminal with `npm start`.');
  process.exitCode = 1;
});
