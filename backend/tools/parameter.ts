/**
 * @file Consulta y cambia parámetros. Uso `npm run param -- [nombre valor]`.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 */

import { databasePath, openDatabase } from '../config/database.ts';
import { ParameterStore } from '../config/parameters.ts';
import { Translator } from '../i18n/translator.ts';

const database = openDatabase(databasePath(process.env));
const store = new ParameterStore(database);
const parameters = store.load();
const translator = new Translator(parameters.locale, parameters.fallbackLocale);
const [name, text] = process.argv.slice(2);

/**
 * Interpreta el texto como JSON. Si no lo es, lo toma como texto simple.
 *
 * @param raw Valor escrito en la terminal.
 * @returns Valor interpretado.
 */
function parseValue(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

if (name === undefined) {
  console.table(parameters);
} else if (text !== undefined && store.save(name, parseValue(text))) {
  console.log(translator.translate('console.parameterSaved', { name }));
} else {
  console.error(translator.translate('console.parameterRejected', { name }));
  process.exitCode = 1;
}
