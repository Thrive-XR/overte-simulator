/**
 * @file Rutas del proyecto y base de datos de parámetros.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module config/database
 */

import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/**
 * Convierte una ruta relativa al backend en una ruta absoluta.
 *
 * @param path Ruta relativa o absoluta.
 * @returns Ruta absoluta.
 */
export const fromRoot = (path: string) => resolve(ROOT, path);

/**
 * Ubica la base de datos. La variable SIM_DATABASE permite usar otra.
 *
 * @param env Variables de entorno.
 * @returns Ruta de la base de datos.
 */
export const databasePath = (env: NodeJS.ProcessEnv) => env.SIM_DATABASE ?? fromRoot('data/simulator.db');

const script = (name: string) => readFileSync(new URL(`../database/${name}`, import.meta.url), 'utf8');

/**
 * Abre la base de datos. Si está vacía, crea las tablas y carga los valores iniciales.
 *
 * @param path Ruta del archivo o `:memory:`.
 * @returns Base de datos lista para consultar.
 */
export function openDatabase(path: string): DatabaseSync {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path);
  const { user_version: version } = database.prepare('PRAGMA user_version').get()!;
  const apply = (...names: string[]) =>
    database.exec(`BEGIN; ${names.map(script).join('')} PRAGMA user_version = 2; COMMIT;`);
  if (version === 0) apply('schema.sql', 'seed.sql');
  if (version === 1) apply('migration_2.sql');
  return database;
}
