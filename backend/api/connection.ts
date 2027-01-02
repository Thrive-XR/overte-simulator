/**
 * @file Conexión WebSocket de un participante.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module api/connection
 */

import type { RawData, WebSocket } from 'ws';
import type { Participant } from '../domain/participant.ts';
import type { Data, Message } from '../domain/types.ts';
import { AppError, describeError } from '../errors/errors.ts';
import { send } from './participants.ts';
import { parseMessage } from './protocol.ts';
import type { ConnectionContext } from './types.ts';

/** Atiende una conexión durante toda su vida. */
export class Connection {
  readonly #socket: WebSocket;
  readonly #context: ConnectionContext;
  readonly #helloTimer: NodeJS.Timeout;
  #client: Participant | null = null;

  constructor(socket: WebSocket, context: ConnectionContext) {
    this.#socket = socket;
    this.#context = context;
    const { closeCodeHelloTimeout, helloTimeoutMs } = context.parameters;
    const expire = () => socket.close(closeCodeHelloTimeout, 'hello timeout');
    this.#helloTimer = setTimeout(expire, helloTimeoutMs);
    socket.on('error', context.onError);
    socket.on('message', (raw, isBinary) => this.#receive(raw, isBinary));
    socket.on('close', () => this.#close());
  }

  #receive(raw: RawData, isBinary: boolean): void {
    let id: string | null = null;
    try {
      if (isBinary) throw new AppError('BAD_MESSAGE');
      const message = parseMessage(raw.toString(), this.#context.parameters.maxIdLength);
      id = message.id;
      if (message.type === 'client.hello') {
        this.#hello(message.data);
        this.#reply(id, { ok: true, data: this.#client });
        return;
      }
      this.#request(message);
    } catch (error) {
      this.#fail(id, error);
    }
  }

  #hello(data: Data): void {
    const { authenticator, participants, service } = this.#context;
    const identity = authenticator.identify(data);
    const known = this.#client;
    if (known && known.key !== identity.key) throw new AppError('FORBIDDEN');
    if (known) return;
    clearTimeout(this.#helloTimer);
    this.#client = identity;
    participants.add(identity, this.#socket);
    service.connectionChanged(identity, true);
  }

  #request(message: Message): void {
    const { participants, service } = this.#context;
    const client = this.#client;
    if (!client) throw new AppError('NOT_IDENTIFIED');
    if (!participants.isCurrent(client, this.#socket)) return;

    const { response, events } = service.handle(client, message, participants.studentNames());
    this.#reply(message.id, response);
    participants.deliver(events);
  }

  #reply(id: string | null, response: object): void {
    send(this.#socket, { type: 'response', id, ...response });
  }

  #fail(id: string | null, error: unknown): void {
    const { translator, parameters, onError } = this.#context;
    if (!(error instanceof AppError)) onError(error);
    this.#reply(id, { ok: false, error: describeError(translator, error) });
    if (error instanceof AppError && error.code === 'UNAUTHORIZED') {
      this.#socket.close(parameters.closeCodeUnauthorized, 'unauthorized');
    }
  }

  #close(): void {
    const { participants, service } = this.#context;
    clearTimeout(this.#helloTimer);
    const client = this.#client;
    if (client && participants.isCurrent(client, this.#socket)) {
      participants.remove(client);
      service.connectionChanged(client, false);
    }
  }
}
