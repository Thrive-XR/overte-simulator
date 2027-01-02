/**
 * @file Atiende los pedidos sobre la escena.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module application/scene_service
 */

import { randomUUID } from 'node:crypto';
import type { Participant } from '../domain/participant.ts';
import type { Message } from '../domain/types.ts';
import { AppError, describeError } from '../errors/errors.ts';
import { AnsweredRequests } from './answered_requests.ts';
import { Session } from './session.ts';
import type { Response, Result, SceneServiceOptions } from './types.ts';

/** Coordina la escena. Todo es síncrono, así dos pedidos nunca se mezclan (RNF04). */
export class SceneService {
  readonly #options: SceneServiceOptions;
  readonly #session: Session;
  readonly #answered: AnsweredRequests<Response>;

  constructor(options: SceneServiceOptions) {
    this.#options = options;
    this.#answered = new AnsweredRequests(options.cacheLimit);
    const { eventLog, translator, onError = () => {} } = options;
    this.#session = new Session(eventLog, translator, onError);
  }

  /** Responde un pedido. Si se repite, devuelve la misma respuesta sin ejecutarlo. */
  handle(client: Participant, { type, id, data }: Message, students: string[]): Result {
    const key = JSON.stringify([client.key, id]);
    const fingerprint = JSON.stringify([type, data]);
    const previous = this.#answered.find(key);
    if (previous) {
      const same = previous.fingerprint === fingerprint;
      const response = same ? previous.response : this.#failure(new AppError('ID_REUSED'));
      return { response, events: [] };
    }

    if (type === 'scene.status') {
      const status = this.#session.status(client, data.since);
      return { response: { ok: true, data: status }, events: [] };
    }

    let result: Result;
    try {
      if (type !== 'scene.start') throw new AppError('UNKNOWN_TYPE');
      result = this.#start(client, data.mode, students);
    } catch (error) {
      if (!(error instanceof AppError)) this.#report(error);
      result = { response: this.#failure(error), events: [] };
    }
    this.#answered.store(key, fingerprint, result.response);
    return result;
  }

  /** Registra que un participante se conectó o se desconectó. */
  connectionChanged(client: Participant, connected: boolean): void {
    this.#session.note(client, connected);
  }

  #report(error: unknown): void {
    this.#options.onError?.(error);
  }

  #failure(error: unknown): Response {
    return { ok: false, error: describeError(this.#options.translator, error) };
  }

  #start(client: Participant, mode: unknown, connectedStudents: string[]): Result {
    if (client.role !== 'teacher') throw new AppError('FORBIDDEN');

    const { scene } = this.#options;
    const sceneActive = this.#session.active !== null;
    const result = scene.start({ mode, connectedStudents, sceneActive });
    const events = this.#session.publish(result.events);
    if (!result.ok) {
      this.#session.record(events);
      return { response: this.#failure(new AppError(result.code, result.details)), events };
    }

    const sceneId = `${new Date().toISOString().replace(/[:.]/g, '-')}-${randomUUID().slice(0, 8)}`;
    this.#session.open({ sceneId, state: result.state }, events);
    return { response: { ok: true, data: { sceneId, mode: result.state.mode } }, events };
  }
}
