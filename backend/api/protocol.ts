/**
 * @file Validación de los mensajes y de la identidad de quien los envía.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module api/protocol
 */

import { createHash, timingSafeEqual } from 'node:crypto';
import { Participant } from '../domain/participant.ts';
import type { Data, Message } from '../domain/types.ts';
import { AppError } from '../errors/errors.ts';

const isObject = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const digest = (text: unknown) => createHash('sha256').update(String(text)).digest();

/**
 * Valida la forma de un mensaje {type, id, data}.
 *
 * @param raw Texto recibido.
 * @param maxIdLength Largo máximo del identificador.
 * @returns Mensaje válido.
 * @throws AppError si el mensaje está mal formado.
 */
export function parseMessage(raw: string, maxIdLength: number): Message {
  let message: unknown;
  try {
    message = JSON.parse(raw);
  } catch {
    throw new AppError('BAD_MESSAGE');
  }
  if (!isObject(message)) throw new AppError('BAD_MESSAGE');

  const { type, id, data = {} } = message;
  const validId = typeof id === 'string' && id.length > 0 && id.length <= maxIdLength;
  if (typeof type !== 'string' || !validId || !isObject(data)) throw new AppError('BAD_MESSAGE');
  return { type, id, data };
}

/** Reconoce quién se conecta. */
export class Authenticator {
  readonly #token: string;
  readonly #studentNames: string[];

  /**
   * @param token Clave exigida. Vacía si no se exige.
   * @param studentNames Estudiantes de la escena.
   */
  constructor(token: string, studentNames: string[]) {
    this.#token = token;
    this.#studentNames = studentNames;
  }

  /**
   * @param data Campos `role`, `name` y `token` de `client.hello`.
   * @returns El participante reconocido.
   * @throws AppError si la clave, el rol o el nombre no son válidos.
   */
  identify({ role, name, token }: Data): Participant {
    if (this.#token && !timingSafeEqual(digest(token), digest(this.#token))) {
      throw new AppError('UNAUTHORIZED');
    }
    if (role === 'student' && typeof name === 'string' && this.#studentNames.includes(name)) {
      return new Participant(role, name);
    }
    if (role === 'teacher' || role === 'transcriber') return new Participant(role);
    throw new AppError('INVALID_ROLE');
  }
}
