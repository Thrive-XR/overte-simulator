/**
 * @file Lleva la lista de participantes conectados.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module api/participants
 */

import type { WebSocket } from 'ws';
import type { Participant } from '../domain/participant.ts';
import type { NumberedEvent } from '../domain/types.ts';

/** Envía un mensaje si la conexión sigue abierta. */
export function send(socket: WebSocket, message: object): void {
  if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(message));
}

/** Registro de conexiones. Cada participante tiene una sola. */
export class Participants {
  readonly #entries = new Map<string, { socket: WebSocket; client: Participant }>();
  readonly #replacedCode: number;

  /** @param replacedCode Código de cierre para la conexión reemplazada. */
  constructor(replacedCode: number) {
    this.#replacedCode = replacedCode;
  }

  /** Agrega la conexión y cierra la anterior del mismo participante. */
  add(client: Participant, socket: WebSocket): void {
    this.#entries.get(client.key)?.socket.close(this.#replacedCode, 'replaced');
    this.#entries.set(client.key, { socket, client });
  }

  /** @returns Verdadero si `socket` es la conexión vigente. */
  isCurrent(client: Participant, socket: WebSocket): boolean {
    return this.#entries.get(client.key)?.socket === socket;
  }

  /** Quita al participante. */
  remove(client: Participant): void {
    this.#entries.delete(client.key);
  }

  /** @returns Nombres de los estudiantes conectados. */
  studentNames(): string[] {
    return [...this.#entries.values()]
      .filter(({ client }) => client.role === 'student')
      .map(({ client }) => client.name!);
  }

  /** Envía cada evento a sus destinatarios. */
  deliver(events: NumberedEvent[]): void {
    for (const { socket, client } of this.#entries.values()) {
      for (const event of client.select(events)) send(socket, event);
    }
  }
}
