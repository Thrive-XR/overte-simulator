/**
 * @file Pedidos ya respondidos.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module application/answered_requests
 */

/** Respuesta ya dada a un pedido. */
export interface Answer<T> {
  fingerprint: string;
  response: T;
}

/** Respuestas ya dadas, para no repetir pedidos. Guarda un número limitado. */
export class AnsweredRequests<T> {
  readonly #entries = new Map<string, Answer<T>>();
  readonly #limit: number;

  /** @param limit Máximo de respuestas guardadas. */
  constructor(limit: number) {
    this.#limit = limit;
  }

  /** @returns La respuesta guardada, si el pedido ya se respondió. */
  find(key: string): Answer<T> | undefined {
    return this.#entries.get(key);
  }

  /** Guarda una respuesta y descarta la más antigua si se pasa del límite. */
  store(key: string, fingerprint: string, response: T): void {
    this.#entries.set(key, { fingerprint, response });
    if (this.#entries.size > this.#limit) {
      this.#entries.delete(this.#entries.keys().next().value!);
    }
  }
}
