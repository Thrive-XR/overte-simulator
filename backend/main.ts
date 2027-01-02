/**
 * @file Punto de entrada. Uso `npm start`. La clave de acceso va en SIM_TOKEN.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 */

import { startApplication } from './config/application.ts';
import { databasePath } from './config/database.ts';

const onError = (error: unknown) => console.error(error);

try {
  const { server, parameters, translator, scheme } = await startApplication({
    database: databasePath(process.env),
    token: process.env.SIM_TOKEN,
    onError,
  });
  console.log(translator.translate('console.listening', { scheme, host: parameters.host, port: server.port }));
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close().then(() => process.exit(0)));
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
