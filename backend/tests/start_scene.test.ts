/**
 * @file Pruebas de las reglas de la escena.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { SceneRepository } from '../adapters/scene_repository.ts';
import { openDatabase } from '../config/database.ts';
import { ParameterStore } from '../config/parameters.ts';
import { Scene } from '../domain/scene.ts';

const database = openDatabase(':memory:');
const scene = new SceneRepository(database).find('item_conflict')!;
const limits = new ParameterStore(database).load();
const base = { mode: 'real-time', connectedStudents: ['Camila', 'Mateo'], sceneActive: false };

test('starts in real time with the events in order', () => {
  const result = scene.start(base);
  assert.ok(result.ok);
  assert.equal(result.state.itemHolder, 'Mateo');
  assert.deepEqual(result.events.map((e) => [e.type, e.data.student]), [
    ['student.action', 'Mateo'],
    ['narrator.notice', undefined],
    ['student.utterance', 'Camila'],
    ['student.utterance', 'Mateo'],
  ]);
});

test('reports which student is missing', () => {
  const result = scene.start({ ...base, connectedStudents: ['Camila'] });
  assert.ok(!result.ok);
  assert.equal(result.code, 'STUDENT_MISSING');
  assert.deepEqual(result.details?.missing, ['Mateo']);
  assert.equal(result.events[0].data.key, 'narrator.missingStudents');
});

const code = (change: Partial<typeof base>) => {
  const result = scene.start({ ...base, ...change });
  return result.ok ? null : result.code;
};

test('rejects an open scene, an invalid mode and sequential mode', () => {
  assert.equal(code({ ...base, sceneActive: true }), 'SCENE_ACTIVE');
  assert.equal(code({ ...base, mode: 'other' }), 'INVALID_MODE');
  assert.equal(code({ ...base, mode: 'sequential' }), 'MODE_NOT_IMPLEMENTED');
});

test('validation collects every problem of the scene', () => {
  const broken = new Scene({
    item: 'i', owner: 'x', taker: 'y', startMessage: 's', missingMessage: 'm',
    students: [], openingLines: [{ student: 'z', messageKey: 'k' }],
  });
  assert.equal(broken.problems(limits).length, 4);
});
