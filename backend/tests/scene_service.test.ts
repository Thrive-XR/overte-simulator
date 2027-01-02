/**
 * @file Pruebas de la coordinación de la escena.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { SceneService } from '../application/scene_service.ts';
import { SceneRepository } from '../adapters/scene_repository.ts';
import { openDatabase } from '../config/database.ts';
import { Participant } from '../domain/participant.ts';
import type { EventWriter, LogEntry, Message } from '../domain/types.ts';

const scene = new SceneRepository(openDatabase(':memory:')).find('item_conflict')!;
const teacher = new Participant('teacher');
const both = ['Camila', 'Mateo'];
const start = (id: string, mode = 'real-time'): Message => ({ type: 'scene.start', id, data: { mode } });

function setup(append?: EventWriter['append']) {
  const lines: LogEntry[] = [];
  const errors: unknown[] = [];
  const service = new SceneService({
    scene,
    translator: { translate: (key) => key },
    cacheLimit: 10,
    eventLog: { append: append ?? ((_, entries) => lines.push(...entries)) },
    onError: (e) => errors.push(e),
  });
  return { service, lines, errors };
}

test('a repeated request returns the same response and runs once', () => {
  const { service, lines } = setup();
  const first = service.handle(teacher, start('a'), both);
  const written = lines.length;
  const second = service.handle(teacher, start('a'), both);
  assert.deepEqual(second.response, first.response);
  assert.equal(second.events.length, 0);
  assert.equal(lines.length, written);
});

test('rejects a reused id, a second scene and a student starting', () => {
  const { service } = setup();
  const code = (client: Participant, message: Message) => {
    const { response } = service.handle(client, message, both);
    return response.ok ? null : response.error.code;
  };
  service.handle(teacher, start('a'), both);
  assert.equal(code(teacher, start('a', 'sequential')), 'ID_REUSED');
  assert.equal(code(teacher, start('b')), 'SCENE_ACTIVE');
  assert.equal(code(new Participant('student', 'Mateo'), start('c')), 'FORBIDDEN');
});

test('does not open a scene without a log', () => {
  const { service, errors } = setup(() => { throw new Error('disk full'); });
  const result = service.handle(teacher, start('a'), both);
  assert.equal(!result.response.ok && result.response.error.code, 'LOG_UNAVAILABLE');
  assert.equal(errors.length, 1);
  const status = service.handle(teacher, { type: 'scene.status', id: 's', data: {} }, both);
  assert.equal(status.response.ok && status.response.data.active, false);
});

test('status returns only the events not yet received', () => {
  const { service } = setup();
  service.handle(teacher, start('a'), both);
  const camila = new Participant('student', 'Camila');
  const ask = (since: number) => {
    const { response } = service.handle(camila, { type: 'scene.status', id: 's', data: { since } }, both);
    assert.ok(response.ok);
    return response.data as { lastSeq: number; events: { type: string }[] };
  };
  const all = ask(0);
  assert.deepEqual(all.events.map((e) => e.type), ['student.utterance']);
  assert.equal(ask(all.lastSeq).events.length, 0);
});

test('keeps the missing student notice for a reconnecting teacher', () => {
  const { service } = setup();
  service.handle(teacher, start('a'), ['Camila']);
  const { response } = service.handle(teacher, { type: 'scene.status', id: 's', data: {} }, []);
  assert.ok(response.ok);
  const { events } = response.data as { events: object[] };
  assert.deepEqual(events.map((e) => Object.keys(e)), [['id', 'type', 'data']]);
});
