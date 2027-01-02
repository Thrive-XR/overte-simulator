/**
 * @file Abre el puerto, con o sin cifrado.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module api/transport
 */

import { createServer } from 'node:https';
import { WebSocketServer } from 'ws';
import type { TlsFiles } from '../config/tls.ts';
import type { Parameters } from '../config/parameters.ts';

/** Puerto abierto y la forma de cerrarlo. */
export interface Transport {
  socketServer: WebSocketServer;
  close(): Promise<void>;
}

/**
 * Abre un servidor `wss` si hay certificado y `ws` si no lo hay.
 *
 * @param parameters Dirección, puerto y tamaño máximo de mensaje.
 * @param tls Certificado y clave privada.
 */
export function openTransport(parameters: Parameters, tls?: TlsFiles): Transport {
  const { host, port, maxPayloadBytes: maxPayload } = parameters;
  const web = tls && createServer(tls, (_, response) => response.writeHead(426).end());
  const socketServer = web
    ? new WebSocketServer({ server: web, maxPayload })
    : new WebSocketServer({ host, port, maxPayload });
  web?.listen(port, host);

  const close = () => new Promise<void>((resolve) => {
    for (const socket of socketServer.clients) socket.terminate();
    socketServer.close(() => {
      if (!web) return resolve();
      web.close(() => resolve());
      web.closeAllConnections();
    });
  });
  return { socketServer, close };
}
