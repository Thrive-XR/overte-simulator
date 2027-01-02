/**
 * @file Lee las escenas desde la base de datos.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module adapters/scene_repository
 */

import type { DatabaseSync } from 'node:sqlite';
import { Scene } from '../domain/scene.ts';
import type { OpeningLine, SceneData } from '../domain/types.ts';
import type { StudentData } from '../domain/student.ts';

/** Repositorio de escenas. */
export class SceneRepository {
  readonly #database: DatabaseSync;

  /** @param database Base de datos abierta. */
  constructor(database: DatabaseSync) {
    this.#database = database;
  }

  /**
   * @param id Identificador de la escena.
   * @returns La escena, o null si no existe.
   */
  find(id: string): Scene | null {
    const row = this.#database
      .prepare(`SELECT item, owner, taker, start_message AS startMessage,
        missing_message AS missingMessage FROM scene WHERE id = ?`)
      .get(id) as unknown as Omit<SceneData, 'students' | 'openingLines'> | undefined;
    if (!row) return null;

    const students = this.#database
      .prepare('SELECT name, activation, trust FROM student WHERE scene_id = ?')
      .all(id) as unknown as StudentData[];
    const openingLines = this.#database
      .prepare(`SELECT student, message_key AS messageKey FROM opening_line
        WHERE scene_id = ? ORDER BY position`)
      .all(id) as unknown as OpeningLine[];

    return new Scene({ ...row, students, openingLines });
  }
}
