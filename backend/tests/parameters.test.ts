/**
 * @file Pruebas de los rangos de los parámetros.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../config/database.ts';
import { ParameterStore } from '../config/parameters.ts';

test('rejects values that would break the server', () => {
  const store = new ParameterStore(openDatabase(':memory:'));
  assert.equal(store.save('closeCodeUnauthorized', 5), false);
  assert.equal(store.save('maxPayloadBytes', 0), false);
  assert.equal(store.save('activationMin', 9), false);
  assert.equal(store.save('port', 70000), false);
  assert.equal(store.save('closeCodeUnauthorized', 4999), true);
});
