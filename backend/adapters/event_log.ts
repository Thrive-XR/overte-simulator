/**
 * @file Registro de eventos en archivos JSONL (CU08).
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module adapters/event_log
 */

import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { EventWriter, LogEntry } from '../domain/types.ts';

/**
 * Clase para escribir el archivo JSONL que guardará los registros (logs) de la escena (RF19).
 * Define una escritura síncrona, para detectar si el registro falla.
 */
export class EventLog implements EventWriter {
  readonly #directory: string;
  readonly #prefix: string;

  /** @param options Carpeta de los registros y comienzo del nombre de cada archivo. */
  constructor({ directory, prefix }: { directory: string; prefix: string }) {
    this.#directory = directory;
    this.#prefix = prefix;
  }

  /**
   * Agrega una línea por evento al archivo de una escena, en una sola escritura.
   *
   * @param sceneId Identificador de la escena.
   * @param entries Eventos en el orden en que ocurrieron.
   */
  append(sceneId: string, entries: LogEntry[]): void {
    mkdirSync(this.#directory, { recursive: true });
    const path = join(this.#directory, `${this.#prefix}${sceneId}.jsonl`);
    const time = new Date().toISOString();
    const lines = entries.map((entry) => `${JSON.stringify({ time, ...entry })}\n`);
    appendFileSync(path, lines.join(''));
  }
}
