/**
 * @file Parámetros guardados en la base de datos.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module config/parameters
 */

import type { DatabaseSync } from 'node:sqlite';

const isText = (value: unknown) => typeof value === 'string' && value !== '';
const isTextList = (value: unknown) => Array.isArray(value) && value.every(isText);
const between = (min: number, max = 2_147_483_647) => (value: unknown) =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

const TEXTS = ['locale', 'fallbackLocale', 'sceneId', 'host', 'logDirectory', 'logFilePrefix'] as const;
const POSITIVE = [
  'maxPayloadBytes', 'maxIdLength', 'responseCacheLimit', 'helloTimeoutMs', 'heartbeatMs',
] as const;
const CLOSE_CODES = ['closeCodeReplaced', 'closeCodeHelloTimeout', 'closeCodeUnauthorized'] as const;
const FILES = ['tlsCertFile', 'tlsKeyFile'] as const;
const LIMITS = ['activationMin', 'activationMax', 'trustMin', 'trustMax'] as const;
const PAIRS = [['activationMin', 'activationMax'], ['trustMin', 'trustMax']] as const;

/** Parámetros del backend. */
export type Parameters =
  & Record<(typeof TEXTS | typeof FILES)[number], string>
  & Record<(typeof POSITIVE | typeof CLOSE_CODES | typeof LIMITS)[number] | 'port', number>
  & { loopbackHosts: string[] };

const RULES = new Map<string, (value: unknown) => boolean>([
  ...TEXTS.map((name) => [name, isText] as const),
  ...POSITIVE.map((name) => [name, between(1)] as const),
  ...CLOSE_CODES.map((name) => [name, between(3000, 4999)] as const),
  ...LIMITS.map((name) => [name, between(0)] as const),
  ...FILES.map((name) => [name, (value: unknown) => typeof value === 'string'] as const),
  ['port', between(0, 65_535)],
  ['loopbackHosts', isTextList],
]);

/** @returns Nombres con un valor fuera de rango o un mínimo mayor que su máximo. */
function invalidNames(values: Record<string, unknown>): string[] {
  const found = [...RULES].filter(([name, isValid]) => !isValid(values[name])).map(([n]) => n);
  const crossed = PAIRS.filter(([min, max]) => (values[min] as number) > (values[max] as number));
  return [...found, ...crossed.flat()];
}

/** Lee, valida y cambia los parámetros. */
export class ParameterStore {
  readonly #database: DatabaseSync;

  /** @param database Base de datos abierta. */
  constructor(database: DatabaseSync) {
    this.#database = database;
  }

  /**
   * Lee todos los parámetros y falla si alguno no es válido.
   *
   * @returns Parámetros por nombre.
   */
  load(): Readonly<Parameters> {
    const values = this.#read();
    const invalid = invalidNames(values);
    if (invalid.length > 0) throw new Error(`Invalid parameters: ${invalid.join(', ')}`);
    return Object.freeze(values) as unknown as Parameters;
  }

  /**
   * Cambia el valor de un parámetro que ya existe.
   *
   * @returns Falso si el nombre no existe o el valor no es válido.
   */
  save(name: string, value: unknown): boolean {
    if (!RULES.has(name) || invalidNames({ ...this.#read(), [name]: value }).includes(name)) {
      return false;
    }
    const update = this.#database.prepare('UPDATE parameter SET value = ? WHERE name = ?');
    return update.run(JSON.stringify(value), name).changes === 1;
  }

  #read(): Record<string, unknown> {
    const rows = this.#database.prepare('SELECT name, value FROM parameter').all();
    return Object.fromEntries(
      rows.map((row) => [row.name as string, JSON.parse(row.value as string) as unknown]),
    );
  }
}
