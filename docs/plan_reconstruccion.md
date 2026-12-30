<!--
@file docs/plan_reconstruccion.md
@description
Propone cómo organizar el simulador y en qué orden revisarlo. No tiene código.
@author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
@author Pilar Jara-Coatt
@author Javier Mella-Norambuena
@author Paulo Coronado-Sánchez
@copyright 2026 Thrive-XR Simulator. Ver NOTICE
@license Apache-2.0
-->

# Plan para reconstruir el simulador (borrador para revisión)

## 1. Cómo se organiza el código

El código se separa en dos carpetas. En `frontend` van los programas que corren dentro de Overte. Muestran lo que pasa en el aula y avisan lo que hace el docente. En `backend` van los programas que toman las decisiones, como saber cuánto sube la tensión.

```
frontend/
  agent/        el avatar de cada estudiante
  interface/    el aula, el elemento en disputa y la posición del docente
backend/
  api/          recibe los pedidos y envía las respuestas
  application/  coordina la escena, los comandos y el informe
  domain/       las reglas del conflicto, el clasificador y el guion
  adapters/     conecta con el modelo de IA, la voz, los archivos y los mensajes
  errors/       la lista de todos los errores
  data/         escenas, guiones, fichas de estudiantes y reglas
  tests/        las pruebas
docs/
```

Las reglas del conflicto, en `domain`, no importan nada del resto del sistema. No envían ni reciben datos por la red, ni llaman a Overte o al modelo de IA. Por eso se pueden probar solas (RNF06).

## 2. Cómo se comunican Overte y el backend

Esa comunicación se define en una API, que es la lista de pedidos que el backend acepta. Los pedidos se envían por HTTP. Las respuestas de los estudiantes viajan por un canal WebSocket, una conexión que queda abierta. Así cada avatar recibe su frase apenas está lista, sin tener que preguntar.

| Pedido | Para qué sirve |
|---|---|
| POST /scenes | Iniciar una escena |
| GET /scenes/current | Ver cómo va la escena |
| POST /scenes/current/interventions | Enviar lo que dijo el docente |
| PUT /scenes/current/teacher-position | Avisar dónde está el docente |
| POST /scenes/current/close | Cerrar la escena |
| GET /scenes/current/report | Pedir el informe |
| WS /events | Enviar a Overte las frases, las acciones y los avisos del narrador |

## 3. Encabezado de cada archivo

Cada archivo empieza como este documento, con su nombre, una descripción corta, los cuatro autores, el año y la licencia. Si el archivo se ejecuta a mano, también lleva un ejemplo de cómo hacerlo.

El encabezado se escribe como comentario, según el tipo de archivo. Los archivos JSON no permiten comentarios, así que su autoría queda anotada en el archivo `NOTICE`.

## 4. En qué orden se revisa

Un caso de uso (CU) es algo que el sistema hace para alguien, por ejemplo iniciar la escena.

| Paso | Casos de uso | Qué se revisa |
|---|---|---|
| 1 | CU01, CU02 | Iniciar la escena y ver que los estudiantes estén conectados |
| 2 | CU09, CU11, CU13 | Lo que escribe el docente y qué tipo de acto es |
| 3 | CU14, CU17, CU18, CU19 | Cómo cambia el conflicto |
| 4 | CU15, CU16 | Lo que responden los estudiantes y qué dicen si el modelo falla |
| 5 | CU06 a CU08, CU24 a CU26 | Cerrar la escena, hacer el informe y guardar lo ocurrido |
| 6 | CU03, CU05, CU20 a CU23 | El modo con opciones predefinidas (secuencial) |
| 7 | CU10, CU12 | La voz y la cercanía del docente |

CU04, mediar en tiempo real, reúne varios de estos casos y se revisa a medida que avanzan.

De cada caso usted recibe primero una descripción de lo que hará, los datos que entran y salen, y cómo se va a probar. El código empieza solo cuando usted lo aprueba.

## 5. Primer caso para revisar, CU01 Iniciar la escena

| Aspecto | Propuesta |
|---|---|
| Quién lo usa | El docente |
| Antes de empezar | Camila y Mateo están conectados y no hay otra escena abierta |
| Qué hace el docente | Escribe `/escena tiempo-real` o `/escena secuencial` |
| En tiempo real | El sistema revisa que estén los dos, pasa el elemento a la mesa de Mateo, el narrador lo cuenta y hablan Camila y luego Mateo |
| En secuencial | El sistema revisa que el guion esté bien escrito y muestra la primera parte con sus opciones |
| Si falta un estudiante | El narrador dice quién falta y la escena no empieza |
| Si ya hay una escena | El sistema no abre otra y pide usar `/escena fin` |
| Al terminar | La escena queda abierta y se guarda que empezó |
| Cómo se prueba | Un inicio correcto en cada modo y los dos casos de falla |
| Requisitos que cumple | RF01, RF02, RF16, RNF05 |

Antes de aprobarlo hay dos preguntas.

La primera es sobre el elemento. El requisito RF02 pide que Mateo lo tome solo en tiempo real, pero el guion del modo secuencial también cuenta que lo toma. Se propone moverlo en los dos modos.

La segunda es sobre cómo empieza el conflicto. La sección 19.11 del libro dice que puede empezar al azar, mientras CU01 solo habla del comando. Se propone dejar solo el comando en esta versión.

## 6. Lo que falta o no coincide entre los documentos

| Tema | Qué pasa | Qué se propone |
|---|---|---|
| Trabajo anterior | El documento técnico supone que ya existen el aula, el programa base de los avatares, el servicio de IA y la voz | Describirlos como casos nuevos |
| Charla antes del conflicto | La sección 19.11 dice que los estudiantes pueden conversar, pero ningún requisito lo pide | Dejarla fuera de esta versión |
| Motor de reglas | La sección 19.3 pide poder cambiar las reglas sin rehacer el módulo y el documento técnico no explica cómo | Escribir las reglas en archivos dentro de `data` |
| Mensajes con otros módulos | La sección 19.1 los menciona sin detalle | Definir cómo serán y enviarlos más adelante |
| Cifras de las reglas | El documento técnico dice cuánto pesan la confianza, la repetición y la distancia, y la sección 19 no | Usar esas cifras y dejarlas editables |
| Repetir un acto (RF09) | El requisito dice que pierde efecto, la regla dice que vale la mitad cada vez | Que valga la mitad |
| Clasificador | Solo hay frases de ejemplo | Revisar en el paso 2 qué frases reconoce |
| Guion secuencial | Faltan las frases de los estudiantes, las palabras clave y el efecto de cada opción | Escribirlas y revisarlas en el paso 6 |
| Dónde corre el modelo de IA | El documento técnico dice local o remoto, y RNF03 pide que todo sea local | Solo local |
| Facilitador y salida segura | La sección 19.12 los exige antes de usar el simulador con docentes | Prever su lugar y hacerlos después |
