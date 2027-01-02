/**
 * @file Puerta de enlace WebSocket del backend.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module api/server
 */

import type { AddressInfo } from 'node:net';
import type { WebSocket, WebSocketServer } from 'ws';
import type { SceneService } from '../application/scene_service.ts';
import type { Parameters } from '../config/parameters.ts';
import type { TlsFiles } from '../config/tls.ts';
import type { Translate } from '../domain/types.ts';
import { Connection } from './connection.ts';
import { Participants } from './participants.ts';
import { Authenticator } from './protocol.ts';
import { openTransport, type Transport } from './transport.ts';
import type { ConnectionContext } from './types.ts';

/** Lo que el servidor necesita para funcionar. */
export interface ServerOptions {
  parameters: Parameters;
  token: string;
  service: SceneService;
  studentNames: string[];
  translator: Translate;
  onError?: (error: unknown) => void;
  tls?: TlsFiles;
}

/** Servidor WebSocket. */
export class Server {
  readonly #context: ConnectionContext;
  readonly #alive = new WeakMap<WebSocket, boolean>();
  readonly #tls?: TlsFiles;
  #transport?: Transport;
  #heartbeat?: NodeJS.Timeout;

  constructor({ token, studentNames, tls, onError = () => {}, ...rest }: ServerOptions) {
    this.#tls = tls;
    this.#context = {
      ...rest,
      onError,
      participants: new Participants(rest.parameters.closeCodeReplaced),
      authenticator: new Authenticator(token, studentNames),
    };
  }

  /** Puerto en el que escucha. */
  get port(): number {
    return (this.#sockets.address() as AddressInfo).port;
  }

  /** @returns El mismo servidor, ya escuchando. */
  listen(): Promise<Server> {
    const { parameters } = this.#context;
    this.#transport = openTransport(parameters, this.#tls);
    const { socketServer } = this.#transport;
    socketServer.on('connection', (socket) => this.#accept(socket));

    return new Promise((resolve, reject) => {
      socketServer.once('error', reject);
      socketServer.once('listening', () => {
        socketServer.on('error', this.#context.onError);
        this.#heartbeat = setInterval(() => this.#checkAlive(), parameters.heartbeatMs);
        resolve(this);
      });
    });
  }

  /** @returns Se cumple cuando el servidor queda cerrado. */
  close(): Promise<void> {
    clearInterval(this.#heartbeat);
    return this.#transport!.close();
  }

  get #sockets(): WebSocketServer { return this.#transport!.socketServer; }

  #accept(socket: WebSocket): void {
    this.#alive.set(socket, true);
    socket.on('pong', () => this.#alive.set(socket, true));
    new Connection(socket, this.#context);
  }

  #checkAlive(): void {
    for (const socket of this.#sockets.clients) {
      if (!this.#alive.get(socket)) {
        socket.terminate();
        continue;
      }
      this.#alive.set(socket, false);
      socket.ping();
    }
  }
}
