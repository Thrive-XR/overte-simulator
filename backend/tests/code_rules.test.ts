/**
 * @file Comprueba las reglas de escritura del código y los idiomas.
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
import { fromRoot } from '../config/database.ts';
import { ERROR_CODES } from '../errors/errors.ts';

const MAX_LINES = Number(process.env.SIM_MAX_LINES ?? 100);
const IGNORED = /(^|\/)(node_modules|logs|docs-api)(\/|$)|package-lock\.json$|\.db$/;
const files = readdirSync(fromRoot('.'), { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name))
  .filter((path) => !IGNORED.test(path.slice(fromRoot('.').length + 1)));
const read = (path: string) => readFileSync(path, 'utf8');

test('no file exceeds the line limit', () => {
  const long = files.filter((path) => read(path).trimEnd().split('\n').length > MAX_LINES);
  assert.deepEqual(long, []);
});

test('TypeScript files only use documentation comments', () => {
  const plain = /^\s*(\/\/|\/\*(?!\*))/m;
  assert.deepEqual(files.filter((path) => path.endsWith('.ts') && plain.test(read(path))), []);
});

test('every locale has the same keys, including all error codes', () => {
  const keys = (node: object, prefix = ''): string[] =>
    Object.entries(node).flatMap(([name, value]) =>
      typeof value === 'object' ? keys(value, `${prefix}${name}.`) : `${prefix}${name}`);
  const load = (name: string) => keys(JSON.parse(read(fromRoot(`i18n/locales/${name}.json`)))).sort();
  assert.deepEqual(load('en'), load('es'));
  for (const code of ERROR_CODES) assert.ok(load('es').includes(`errors.${code}`), code);
});
