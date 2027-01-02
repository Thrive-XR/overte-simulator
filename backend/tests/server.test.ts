/**
 * @file Pruebas de la puerta de enlace.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { boot, connect } from './helpers.ts';

test('rejects malformed and unidentified messages', async (t) => {
  const { server } = await boot(t);
  const client = await connect(server.port);
  client.socket.send('not json');
  assert.equal((await client.next()).error.code, 'BAD_MESSAGE');
  assert.equal((await client.send('scene.start', 'r', {})).error.code, 'NOT_IDENTIFIED');
  const unknown = await client.send('client.hello', 'h', { role: 'student', name: 'Other' });
  assert.equal(unknown.error.code, 'INVALID_ROLE');
});

test('closes the connection when the token is wrong', async (t) => {
  const { server } = await boot(t, { token: 'secret' });
  const client = await connect(server.port);
  const closed = client.closed();
  const rejected = await client.send('client.hello', 'h', { role: 'teacher' });
  assert.equal(rejected.error.code, 'UNAUTHORIZED');
  assert.equal(await closed, 4003);
  const good = await connect(server.port);
  assert.equal((await good.send('client.hello', 'h', { role: 'teacher', token: 'secret' })).ok, true);
});

test('replaces the previous connection on reconnect', async (t) => {
  const { server } = await boot(t);
  const first = await connect(server.port);
  await first.send('client.hello', 'h', { role: 'teacher' });
  const closed = first.closed();
  const second = await connect(server.port);
  await second.send('client.hello', 'h', { role: 'teacher' });
  assert.equal(await closed, 4000);
});

test('requires a token outside the local computer', async (t) => {
  await assert.rejects(boot(t, { overrides: { host: '0.0.0.0' } }), /SIM_TOKEN/);
});

test('refuses to start with students out of range', async (t) => {
  await assert.rejects(boot(t, { overrides: { activationMax: 1 } }), /Camila\.activation/);
});
