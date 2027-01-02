/**
 * @file Arma la aplicación con sus dependencias.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module config/application
 */

import { EventLog } from '../adapters/event_log.ts';
import { SceneRepository } from '../adapters/scene_repository.ts';
import { Server } from '../api/server.ts';
import { SceneService } from '../application/scene_service.ts';
import { Translator } from '../i18n/translator.ts';
import { fromRoot, openDatabase } from './database.ts';
import { ParameterStore, type Parameters } from './parameters.ts';
import { loadTls } from './tls.ts';

/** Opciones de arranque. */
export interface ApplicationOptions {
  /** Ruta de la base de datos. */
  database: string;
  /** Clave de acceso. */
  token?: string;
  /** Parámetros que se reemplazan, usado en pruebas. */
  overrides?: Partial<Parameters>;
  /** Recibe cada error no previsto. */
  onError?: (error: unknown) => void;
}

/** Lee la configuración, valida la escena y abre el servidor. */
export async function startApplication(
  { database, token = '', overrides = {}, onError }: ApplicationOptions,
) {
  const connection = openDatabase(database);
  try {
    const parameters = { ...new ParameterStore(connection).load(), ...overrides };
    const translator = new Translator(parameters.locale, parameters.fallbackLocale);
    if (!parameters.loopbackHosts.includes(parameters.host) && !token) {
      throw new Error(translator.translate('console.tokenRequired'));
    }
    const tls = loadTls(parameters, translator);
    const scene = new SceneRepository(connection).find(parameters.sceneId);
    const fields = scene ? scene.problems(parameters) : ['sceneId'];
    if (!scene || fields.length > 0) {
      const values = { scene: parameters.sceneId, fields };
      throw new Error(translator.translate('console.invalidScene', values));
    }
    const eventLog = new EventLog({
      directory: fromRoot(parameters.logDirectory),
      prefix: parameters.logFilePrefix,
    });
    const service = new SceneService({
      scene, eventLog, translator, onError, cacheLimit: parameters.responseCacheLimit,
    });
    const { studentNames } = scene;
    const server = await new Server({
      parameters, token, tls, service, studentNames, translator, onError,
    }).listen();
    return { server, parameters, translator, scheme: tls ? 'wss' : 'ws' };
  } finally {
    connection.close();
  }
}
