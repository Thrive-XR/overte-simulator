/**
 * @file Tipos compartidos del dominio.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module domain/types
 */

import type { ErrorCode } from '../errors/errors.ts';
import type { StudentData } from './student.ts';

/** Quién puede conectarse. */
export type Role = 'teacher' | 'student' | 'transcriber';

/** Destino de un evento. */
export interface Client {
  role: Role;
  name?: string;
}

/** Datos de un evento o de un pedido. */
export type Data = Record<string, unknown>;

/** Evento que todavía no tiene número. */
export interface SceneEvent {
  type: string;
  to: Client;
  data: Data;
}

/** Evento listo para enviar. */
export interface NumberedEvent extends SceneEvent {
  id: number;
}

/** Evento tal como lo recibe un participante. */
export type WireEvent = Omit<NumberedEvent, 'to'>;

/** Línea del registro de una escena. */
export type LogEntry =
  Pick<SceneEvent, 'type' | 'data'> & Partial<Pick<NumberedEvent, 'id' | 'to'>>;

/** Pedido de un participante. */
export interface Message {
  type: string;
  id: string;
  data: Data;
}

/** Traduce una clave a un texto. */
export interface Translate {
  translate(key: string, values?: Data): string;
}

/** Guarda los eventos de una escena. */
export interface EventWriter {
  append(sceneId: string, entries: LogEntry[]): void;
}

/** Rangos permitidos para los estudiantes. */
export interface Limits {
  activationMin: number;
  activationMax: number;
  trustMin: number;
  trustMax: number;
}

/** Estado con el que empieza una escena. */
export interface SceneState {
  mode: string;
  itemHolder: string;
  students: Record<string, { activation: number; trust: number }>;
}

/** Resultado de intentar iniciar una escena. */
export type StartResult =
  | { ok: true; state: SceneState; events: SceneEvent[] }
  | { ok: false; code: ErrorCode; details?: Data; events: SceneEvent[] };

/** Frase que un estudiante dice al empezar. */
export interface OpeningLine {
  student: string;
  messageKey: string;
}

/** Datos con los que se crea una escena. */
export interface SceneData {
  item: string;
  owner: string;
  taker: string;
  startMessage: string;
  missingMessage: string;
  students: StudentData[];
  openingLines: OpeningLine[];
}
