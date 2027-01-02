/**
 * @file Prueba de CU01 completo por WebSocket.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { boot, connect } from './helpers.ts';

test('starts the scene over WebSocket and logs it as JSONL', async (t) => {
  const { server, directory } = await boot(t);
  const join3 = async (data: object) => {
    const client = await connect(server.port);
    await client.send('client.hello', 'hello', data);
    return client;
  };
  const teacher = await join3({ role: 'teacher' });
  const camila = await join3({ role: 'student', name: 'Camila' });
  const mateo = await join3({ role: 'student', name: 'Mateo' });

  const response = await teacher.send('scene.start', 'r1', { mode: 'real-time' });
  assert.equal(response.ok, true);
  assert.equal((await teacher.next()).data.text, 'Mateo tomó sin permiso el elemento de Camila.');
  assert.equal((await mateo.next()).type, 'student.action');
  assert.equal((await camila.next()).type, 'student.utterance');
  assert.equal((await mateo.next()).type, 'student.utterance');

  const [file] = readdirSync(directory);
  const lines = readFileSync(join(directory, file), 'utf8').trim().split('\n');
  assert.deepEqual(lines.map((line) => JSON.parse(line).type), [
    'scene.started', 'student.action', 'narrator.notice', 'student.utterance', 'student.utterance',
  ]);
  const action = JSON.parse(lines[1]);
  assert.deepEqual(Object.keys(action), ['time', 'id', 'type', 'to', 'data']);
  assert.equal(action.data.item, 'disputed_item');
});

test('warns the teacher when a student is missing, in the configured locale', async (t) => {
  const { server, directory } = await boot(t, { overrides: { locale: 'en' } });
  const teacher = await connect(server.port);
  await teacher.send('client.hello', 'h', { role: 'teacher' });
  const response = await teacher.send('scene.start', 'r', { mode: 'real-time' });
  assert.equal(response.error.code, 'STUDENT_MISSING');
  assert.equal(
    (await teacher.next()).data.text,
    'The scene cannot start. Waiting for Camila and Mateo.',
  );
  assert.deepEqual(readdirSync(directory), []);
});
