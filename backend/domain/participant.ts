/**
 * @file Participante conectado y los eventos que le corresponden.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module domain/participant
 */

import type { Client, NumberedEvent, Role, WireEvent } from './types.ts';

/** Profesor, estudiante o transcriptor identificado. */
export class Participant implements Client {
  readonly role: Role;
  readonly name?: string;

  constructor(role: Role, name?: string) {
    this.role = role;
    this.name = name;
  }

  /** Identifica al participante aunque cambie de conexión. */
  get key(): string {
    return JSON.stringify([this.role, this.name ?? null]);
  }

  /** @returns Los eventos dirigidos a este participante, en el formato en que se envían. */
  select(events: NumberedEvent[]): WireEvent[] {
    return events
      .filter(({ to }) => to.role === this.role && (to.name === undefined || to.name === this.name))
      .map(({ id, type, data }) => ({ id, type, data }));
  }
}
