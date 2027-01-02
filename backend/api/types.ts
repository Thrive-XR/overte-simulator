/**
 * @file Tipos de la puerta de enlace.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module api/types
 */

import type { SceneService } from '../application/scene_service.ts';
import type { Parameters } from '../config/parameters.ts';
import type { Translate } from '../domain/types.ts';
import type { Participants } from './participants.ts';
import type { Authenticator } from './protocol.ts';

/** Lo que comparten todas las conexiones. */
export interface ConnectionContext {
  parameters: Parameters;
  participants: Participants;
  service: SceneService;
  authenticator: Authenticator;
  translator: Translate;
  onError: (error: unknown) => void;
}
