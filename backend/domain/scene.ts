/**
 * @file Escena de conflicto y reglas para iniciarla (CU01 y CU02).
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module domain/scene
 */

import type { ErrorCode } from '../errors/errors.ts';
import { Student } from './student.ts';
import type {
  Client, Data, Limits, SceneData, SceneEvent, SceneState, StartResult,
} from './types.ts';

const TEACHER: Client = Object.freeze({ role: 'teacher' });
const toStudent = (name: string): Client => ({ role: 'student', name });
const notice = (key: string, params: Data): SceneEvent =>
  ({ type: 'narrator.notice', to: TEACHER, data: { key, params } });

/** Escena de conflicto. No lee archivos ni usa la red. Sus textos salen como claves. */
export class Scene {
  /** Modos de ejecución. */
  static readonly MODES = Object.freeze({ REAL_TIME: 'real-time', SEQUENTIAL: 'sequential' });

  readonly #students: Map<string, Student>;
  readonly #data: Omit<SceneData, 'students'>;

  /** @param data Elemento, dueño, quien lo toma, mensajes, estudiantes y frases. */
  constructor({ students, ...data }: SceneData) {
    this.#data = data;
    this.#students = new Map(students.map((student) => [student.name, new Student(student)]));
  }

  /** Nombres de los estudiantes. */
  get studentNames(): string[] {
    return [...this.#students.keys()];
  }

  /**
   * @param limits Rangos permitidos.
   * @returns Campos con problemas. Vacío si la escena es válida.
   */
  problems(limits: Limits): string[] {
    const { owner, taker, openingLines } = this.#data;
    const found = this.#students.size === 0 ? ['students'] : [];
    for (const student of this.#students.values()) found.push(...student.problems(limits));
    if (!this.#students.has(owner)) found.push('owner');
    if (!this.#students.has(taker)) found.push('taker');
    openingLines.forEach((line, index) => {
      if (!this.#students.has(line.student)) found.push(`openingLines[${index}].student`);
    });
    return found;
  }

  /** Decide si la escena puede empezar y qué ocurre al empezar. */
  start({ mode, connectedStudents, sceneActive }: {
    mode: unknown;
    connectedStudents: string[];
    sceneActive: boolean;
  }): StartResult {
    const fail = (code: ErrorCode, details?: Data, events: SceneEvent[] = []): StartResult =>
      ({ ok: false, code, details, events });

    const { REAL_TIME, SEQUENTIAL } = Scene.MODES;
    if (mode !== REAL_TIME && mode !== SEQUENTIAL) return fail('INVALID_MODE');
    if (sceneActive) return fail('SCENE_ACTIVE');
    if (mode === SEQUENTIAL) return fail('MODE_NOT_IMPLEMENTED');

    const missing = this.studentNames.filter((name) => !connectedStudents.includes(name));
    if (missing.length > 0) {
      const events = [notice(this.#data.missingMessage, { names: missing })];
      return fail('STUDENT_MISSING', { missing }, events);
    }
    return { ok: true, state: this.#initialState(mode), events: this.#openingEvents() };
  }

  #initialState(mode: string): SceneState {
    const students = Object.fromEntries(
      [...this.#students].map(([name, student]) => [name, student.snapshot()]),
    );
    return { mode, itemHolder: this.#data.taker, students };
  }

  #openingEvents(): SceneEvent[] {
    const { item, owner, taker, startMessage, openingLines } = this.#data;
    const lines = openingLines.map(({ student: name, messageKey }) => ({
      type: 'student.utterance',
      to: toStudent(name),
      data: { student: name, key: messageKey, level: this.#students.get(name)!.level },
    }));
    return [
      { type: 'student.action', to: toStudent(taker), data: { student: taker, action: 'take', item } },
      notice(startMessage, { owner, taker }),
      ...lines,
    ];
  }
}
