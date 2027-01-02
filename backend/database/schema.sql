-- Estructura de la base de datos de parámetros.
-- Autores: Fabiola Sáez-Delgado <fsaez@ucsc.cl>, Pilar Jara-Coatt,
-- Javier Mella-Norambuena y Paulo Coronado-Sánchez.
-- Copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE. Licencia Apache-2.0.

CREATE TABLE parameter (
  name TEXT PRIMARY KEY,
  value TEXT NOT NULL CHECK (json_valid(value))
);
CREATE TABLE scene (
  id TEXT PRIMARY KEY,
  item TEXT NOT NULL,
  owner TEXT NOT NULL,
  taker TEXT NOT NULL,
  start_message TEXT NOT NULL,
  missing_message TEXT NOT NULL
);
CREATE TABLE student (
  scene_id TEXT NOT NULL REFERENCES scene (id),
  name TEXT NOT NULL,
  activation REAL NOT NULL,
  trust REAL NOT NULL,
  PRIMARY KEY (scene_id, name)
);
CREATE TABLE opening_line (
  scene_id TEXT NOT NULL REFERENCES scene (id),
  position INTEGER NOT NULL,
  student TEXT NOT NULL,
  message_key TEXT NOT NULL,
  PRIMARY KEY (scene_id, position)
);
