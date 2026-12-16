const assert = require('node:assert/strict');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { test } = require('node:test');

const PORT = 3218;
const BASE_URL = `http://127.0.0.1:${PORT}`;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('backend health, POST, GET e validacao', { timeout: 30000 }, async (t) => {
  const server = spawn(
    process.execPath,
    [path.join(__dirname, '..', 'server.js')],
    {
      cwd: path.join(__dirname, '..'),
      env: { ...process.env, PORT: String(PORT) },
      stdio: 'ignore',
    }
  );

  t.after(() => {
    if (!server.killed) server.kill('SIGTERM');
  });

  let ready = false;
  let lastError;

  // Aguarda o servidor subir sem depender de pausas fixas longas.
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (server.exitCode !== null) {
      throw new Error(`O servidor encerrou antes de iniciar (código ${server.exitCode}).`);
    }

    try {
      const response = await fetch(`${BASE_URL}/health`);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch (error) {
      lastError = error;
    }

    await wait(250);
  }

  assert.equal(ready, true, lastError?.message || 'O servidor não iniciou.');

  const healthResponse = await fetch(`${BASE_URL}/health`);
  const health = await healthResponse.json();
  assert.equal(health.status, 'ok');

  const postResponse = await fetch(`${BASE_URL}/api/locations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      latitude: -8.0476,
      longitude: -34.8770,
      municipio_id: 2611606,
      municipio_nome: 'Recife',
      uf: 'PE',
      endereco: 'Teste automatizado',
    }),
  });

  assert.equal(postResponse.status, 201);
  const created = await postResponse.json();
  assert.equal(created.registro.municipio_nome, 'Recife');

  const getResponse = await fetch(`${BASE_URL}/api/locations?limit=10`);
  assert.equal(getResponse.status, 200);
  const history = await getResponse.json();
  assert.ok(history.registros.some((item) => item.id === created.registro.id));

  const invalidResponse = await fetch(`${BASE_URL}/api/locations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ latitude: 999, longitude: 0 }),
  });
  assert.equal(invalidResponse.status, 400);
});
