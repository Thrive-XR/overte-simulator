/**
 * @file Errores de la aplicación. Los textos viven en los archivos de idioma.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module errors/errors
 */

import type { Data, Translate } from '../domain/types.ts';

/** Códigos que puede recibir un participante. */
export const ERROR_CODES = [
  'BAD_MESSAGE', 'NOT_IDENTIFIED', 'UNAUTHORIZED', 'INVALID_ROLE', 'FORBIDDEN',
  'UNKNOWN_TYPE', 'ID_REUSED', 'INVALID_MODE', 'MODE_NOT_IMPLEMENTED',
  'SCENE_ACTIVE', 'STUDENT_MISSING', 'LOG_UNAVAILABLE', 'INTERNAL',
] as const;

/** Código de error. */
export type ErrorCode = (typeof ERROR_CODES)[number];

/** Error previsto, identificado por un código. */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly details?: Data;

  /**
   * @param code Código del error.
   * @param details Datos adicionales para quien hizo el pedido.
   */
  constructor(code: ErrorCode, details?: Data) {
    super(code);
    this.name = 'AppError';
    this.code = code;
    this.details = details;
  }
}

/**
 * Convierte un error en el objeto que viaja en la respuesta.
 * Un error no previsto se presenta como `INTERNAL`.
 *
 * @param translator Traductor.
 * @param error Error ocurrido.
 * @returns Código, mensaje traducido y detalles si los hay.
 */
export function describeError(translator: Translate, error: unknown) {
  const { code, details } = error instanceof AppError ? error : new AppError('INTERNAL');
  return {
    code,
    message: translator.translate(`errors.${code}`),
    ...(details && { details }),
  };
}
