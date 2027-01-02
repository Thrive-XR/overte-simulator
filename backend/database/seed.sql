-- Valores iniciales. Solo se cargan al crear la base de datos.
-- Autores: Fabiola Sáez-Delgado <fsaez@ucsc.cl>, Pilar Jara-Coatt,
-- Javier Mella-Norambuena y Paulo Coronado-Sánchez.
-- Copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE. Licencia Apache-2.0.

-- Cada valor se guarda como JSON
INSERT INTO parameter (name, value) VALUES
  ('locale', '"es"'),
  ('fallbackLocale', '"en"'),
  ('sceneId', '"item_conflict"'),
  ('host', '"127.0.0.1"'),
  ('port', '8787'),
  ('tlsCertFile', '""'),
  ('tlsKeyFile', '""'),
  ('loopbackHosts', '["127.0.0.1", "::1", "localhost"]'),
  ('logDirectory', '"logs"'),
  ('logFilePrefix', '"scene-"'),
  ('maxPayloadBytes', '65536'),
  ('maxIdLength', '100'),
  ('responseCacheLimit', '1000'),
  ('helloTimeoutMs', '5000'),
  ('heartbeatMs', '15000'),
  ('closeCodeReplaced', '4000'),
  ('closeCodeHelloTimeout', '4001'),
  ('closeCodeUnauthorized', '4003'),
  ('activationMin', '0'),
  ('activationMax', '5'),
  ('trustMin', '0'),
  ('trustMax', '100');

INSERT INTO scene (id, item, owner, taker, start_message, missing_message) VALUES
  ('item_conflict', 'disputed_item', 'Camila', 'Mateo', 'narrator.itemTaken', 'narrator.missingStudents');

INSERT INTO student (scene_id, name, activation, trust) VALUES
  ('item_conflict', 'Camila', 2, 50),
  ('item_conflict', 'Mateo', 1.5, 50);

INSERT INTO opening_line (scene_id, position, student, message_key) VALUES
  ('item_conflict', 1, 'Camila', 'lines.ownerProtest'),
  ('item_conflict', 2, 'Mateo', 'lines.takerExcuse');
