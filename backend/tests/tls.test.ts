/**
 * @file Pruebas del cifrado. Generan un certificado temporal con openssl.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { boot, connect } from './helpers.ts';

test('serves wss and rejects unencrypted clients', async (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'tls-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const tlsCertFile = join(folder, 'cert.pem');
  const tlsKeyFile = join(folder, 'key.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1',
    '-subj', '/CN=localhost', '-keyout', tlsKeyFile, '-out', tlsCertFile], { stdio: 'ignore' });

  const { server, scheme } = await boot(t, { overrides: { tlsCertFile, tlsKeyFile } });
  assert.equal(scheme, 'wss');
  const client = await connect(server.port, 'wss');
  assert.equal((await client.send('client.hello', 'h', { role: 'teacher' })).ok, true);
  await assert.rejects(connect(server.port));
});

test('refuses other computers without a complete certificate', async (t) => {
  const remote = { token: 'secret', overrides: { host: '0.0.0.0' } };
  await assert.rejects(boot(t, remote), /tlsCertFile/);
  await assert.rejects(boot(t, { overrides: { tlsCertFile: 'cert.pem' } }), /tlsKeyFile/);
});
