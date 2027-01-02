/**
 * @file Escena abierta, eventos emitidos y su registro (CU08).
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module application/session
 */

import type { Participant } from '../domain/participant.ts';
import type {
  Data, EventWriter, NumberedEvent, SceneEvent, SceneState, Translate,
} from '../domain/types.ts';
import { AppError } from '../errors/errors.ts';

/** Escena abierta. */
export interface OpenScene {
  sceneId: string;
  state: SceneState;
}

/** Numera los eventos, guarda los emitidos y registra lo que ocurre en la escena. */
export class Session {
  /** Escena abierta, o null si no hay ninguna. */
  active: OpenScene | null = null;

  readonly #writer: EventWriter;
  readonly #translator: Translate;
  readonly #onError: (error: unknown) => void;
  #history: NumberedEvent[] = [];
  #sequence = 0;

  constructor(writer: EventWriter, translator: Translate, onError: (error: unknown) => void) {
    this.#writer = writer;
    this.#translator = translator;
    this.#onError = onError;
  }

  /** @returns Los eventos numerados y con sus textos traducidos. */
  publish(events: SceneEvent[]): NumberedEvent[] {
    return events.map(({ data: { key, params, ...data }, ...event }) => ({
      id: ++this.#sequence,
      ...event,
      data: key ? { ...data, text: this.#translator.translate(key as string, params as Data) } : data,
    }));
  }

  /** Conserva eventos emitidos sin escena abierta, para quien se reconecte. */
  record(events: NumberedEvent[]): void {
    this.#history.push(...events);
  }

  /**
   * Abre la escena. Su inicio se escribe de una sola vez. Sin registro no hay escena.
   *
   * @throws AppError si no se puede escribir.
   */
  open(scene: OpenScene, events: NumberedEvent[]): void {
    const { sceneId, state } = scene;
    try {
      const started = { type: 'scene.started', data: { sceneId, ...state } };
      this.#writer.append(sceneId, [started, ...events]);
    } catch (error) {
      this.#onError(error);
      throw new AppError('LOG_UNAVAILABLE');
    }
    this.active = scene;
    this.#history = [...events];
  }

  /** Registra una conexión o desconexión. Si falla, la escena continúa. */
  note({ role, name }: Participant, connected: boolean): void {
    if (!this.active) return;
    const type = connected ? 'client.connected' : 'client.disconnected';
    try {
      this.#writer.append(this.active.sceneId, [{ type, data: { role, name } }]);
    } catch (error) {
      this.#onError(error);
    }
  }

  /**
   * Resume la escena con los eventos que el participante no ha recibido.
   * Si `since` es mayor que lo emitido, el servidor se reinició y se devuelve todo.
   */
  status(participant: Participant, since: unknown) {
    const known = typeof since === 'number' && Number.isInteger(since) && since <= this.#sequence;
    const from = known ? since : 0;
    return {
      active: this.active !== null,
      sceneId: this.active?.sceneId ?? null,
      mode: this.active?.state.mode ?? null,
      lastSeq: this.#sequence,
      events: participant.select(this.#history.filter((event) => event.id > from)),
    };
  }
}
