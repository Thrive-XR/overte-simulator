/**
 * @file Utilidades compartidas por las pruebas.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 */

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
import type { TestContext } from 'node:test';
import { startApplication } from '../config/application.ts';
import type { Parameters } from '../config/parameters.ts';

/** Opciones para abrir la aplicación en una prueba. */
export interface BootOptions {
  token?: string;
  overrides?: Partial<Parameters>;
}

/** Abre la aplicación en una carpeta temporal que se borra al terminar. */
export async function boot(t: TestContext, { token = '', overrides = {} }: BootOptions = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'sim-'));
  const application = await startApplication({
    database: ':memory:',
    token,
    overrides: { port: 0, logDirectory: directory, ...overrides },
  });
  t.after(async () => {
    await application.server.close();
    rmSync(directory, { recursive: true, force: true });
  });
  return { ...application, directory };
}

/** Cliente de prueba que guarda lo que llega y permite leerlo en orden. */
export async function connect(port: number, scheme = 'ws') {
  const socket = new WebSocket(`${scheme}://127.0.0.1:${port}`, { rejectUnauthorized: false });
  const inbox: any[] = [];
  const waiting: ((message: any) => void)[] = [];
  socket.on('message', (raw) => {
    const message = JSON.parse(raw.toString());
    if (waiting.length) waiting.shift()!(message);
    else inbox.push(message);
  });
  await new Promise<unknown>((resolve, reject) => socket.once('open', resolve).once('error', reject));
  return {
    socket,
    next: (): Promise<any> =>
      (inbox.length ? Promise.resolve(inbox.shift()) : new Promise((r) => waiting.push(r))),
    closed: () => new Promise((resolve) => socket.once('close', resolve)),
    send(type: string, id: string, data: object): Promise<any> {
      socket.send(JSON.stringify({ type, id, data }));
      return this.next();
    },
  };
}
