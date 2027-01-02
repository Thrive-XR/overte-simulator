/**
 * @file Estudiante virtual de una escena.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module domain/student
 */

import type { Limits } from './types.ts';

/** Datos con los que se crea un estudiante. */
export interface StudentData {
  name: string;
  activation: number;
  trust: number;
}

/** Estado emocional y de confianza de un estudiante. */
export class Student {
  readonly name: string;
  readonly activation: number;
  readonly trust: number;

  /** @param data Nombre, activación emocional y confianza. */
  constructor({ name, activation, trust }: StudentData) {
    this.name = name;
    this.activation = activation;
    this.trust = trust;
  }

  /** Nivel entero con el que se expresa. */
  get level(): number {
    return Math.round(this.activation);
  }

  /**
   * @param limits Rangos de activación y confianza.
   * @returns Campos fuera de rango.
   */
  problems(limits: Limits): string[] {
    const within = (value: number, min: number, max: number) => value >= min && value <= max;
    const found: string[] = [];
    if (!within(this.activation, limits.activationMin, limits.activationMax)) {
      found.push(`${this.name}.activation`);
    }
    if (!within(this.trust, limits.trustMin, limits.trustMax)) found.push(`${this.name}.trust`);
    return found;
  }

  /** @returns Copia de sus valores actuales. */
  snapshot() {
    return { activation: this.activation, trust: this.trust };
  }
}
