/**
 * @file Certificado para las conexiones cifradas (wss).
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module config/tls
 */

import { readFileSync } from 'node:fs';
import type { Translate } from '../domain/types.ts';
import { fromRoot } from './database.ts';
import type { Parameters } from './parameters.ts';

/** Certificado y clave privada del servidor. */
export interface TlsFiles {
  cert: Buffer;
  key: Buffer;
}

/**
 * Lee el certificado. Sin él solo se aceptan conexiones desde el mismo equipo.
 *
 * @returns Certificado y clave, o nada si no se configuraron.
 * @throws Error si falta uno de los dos o si se exige cifrado y no hay certificado.
 */
export function loadTls(parameters: Parameters, translator: Translate): TlsFiles | undefined {
  const { tlsCertFile, tlsKeyFile, host, loopbackHosts } = parameters;
  if (Boolean(tlsCertFile) !== Boolean(tlsKeyFile)) {
    throw new Error(translator.translate('console.tlsIncomplete'));
  }
  if (tlsCertFile) {
    return { cert: readFileSync(fromRoot(tlsCertFile)), key: readFileSync(fromRoot(tlsKeyFile)) };
  }
  if (!loopbackHosts.includes(host)) throw new Error(translator.translate('console.tlsRequired'));
  return undefined;
}
