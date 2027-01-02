/**
 * @file Traduce claves a textos del idioma configurado.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 * @module i18n/translator
 */

import { readFileSync } from 'node:fs';
import type { Data, Translate } from '../domain/types.ts';

const load = (locale: string): unknown =>
  JSON.parse(readFileSync(new URL(`./locales/${locale}.json`, import.meta.url), 'utf8'));

const lookup = (messages: unknown, key: string): string | undefined => {
  const found = key.split('.').reduce<any>((node, part) => node?.[part], messages);
  return typeof found === 'string' ? found : undefined;
};

/** Traductor. Si falta una clave usa el idioma de respaldo. */
export class Translator implements Translate {
  readonly #messages: unknown;
  readonly #fallback: unknown;
  readonly #list: Intl.ListFormat;

  /**
   * @param locale Idioma principal.
   * @param fallbackLocale Idioma de respaldo.
   */
  constructor(locale: string, fallbackLocale: string) {
    this.#messages = load(locale);
    this.#fallback = load(fallbackLocale);
    this.#list = new Intl.ListFormat(locale, { type: 'conjunction' });
  }

  /**
   * @param key Clave del texto.
   * @param values Valores para los espacios. Las listas se unen según el idioma.
   * @returns Texto traducido.
   */
  translate(key: string, values: Data = {}): string {
    const text = lookup(this.#messages, key) ?? lookup(this.#fallback, key) ?? key;
    const format = (value: unknown) =>
      Array.isArray(value) ? this.#list.format(value as string[]) : String(value);
    return text.replace(/\{(\w+)\}/g, (whole: string, name: string) =>
      Object.hasOwn(values, name) ? format(values[name]) : whole);
  }
}
