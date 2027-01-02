/**
 * @file Tipos de la capa de aplicación.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module application/types
 */

import type { Scene } from '../domain/scene.ts';
import type { Data, EventWriter, NumberedEvent, Translate } from '../domain/types.ts';
import type { describeError } from '../errors/errors.ts';

/** Respuesta a un pedido. */
export type Response =
  | { ok: true; data: Data }
  | { ok: false; error: ReturnType<typeof describeError> };

/** Respuesta para quien preguntó y eventos que hay que repartir. */
export interface Result {
  response: Response;
  events: NumberedEvent[];
}

/** Lo que el servicio necesita para funcionar. */
export interface SceneServiceOptions {
  scene: Scene;
  eventLog: EventWriter;
  translator: Translate;
  cacheLimit: number;
  onError?: (error: unknown) => void;
}
