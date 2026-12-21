# ODD — Hub de Academia Interna con IA

Documento de definición del MVP (Track #2 — Dicsys Core). Fuente de verdad para alcance, métricas y tareas.

## 1. Problema

En las academias internas el conocimiento queda disperso y sin estructura:

- Los **apuntes** se pierden entre chats, correos y carpetas de Drive; nadie los puede encontrar ni reutilizar después.
- Cada apunte hay que **leerlo, resumirlo y etiquetarlo a mano**, lo que consume tiempo docente y produce criterios inconsistentes.
- Los **exámenes** los redacta el profesor y luego RR. HH. debe **darles formato y cargarlos manualmente**, generando demoras, retrabajo y versiones duplicadas.
- No existe un **punto único de consulta** donde ver apuntes y evaluaciones con su estado de aprobación.

## 2. Resultado esperado

Una aplicación web (**Angular + NestJS + MySQL**) que centralice los apuntes de la academia y use IA (**MiniMax API**, con modo mock) para:

1. **Resumir y etiquetar automáticamente** cada apunte al guardarlo, dejando `summary` y `tags_json` persistidos en MySQL.
2. **Generar borradores de evaluaciones** (opción múltiple y V/F con justificación) a partir de un apunte, en estado `DRAFT`, listos para **revisión y aprobación humana** (`DRAFT` → `APPROVED`).

El resultado se considera logrado cuando un docente puede: crear un curso → subir un apunte → verlo con resumen y tags → generar una evaluación → revisarla → aprobarla, todo desde la app y sin intervención de RR. HH.

## 3. Métricas antes / después

| Métrica | Antes (manual) | Después (MVP con IA) | Cómo se mide |
| :--- | :--- | :--- | :--- |
| Organización y resumen de un apunte | ~15–20 min | < 1 min | Tiempo desde que se sube el apunte hasta tener resumen + tags visibles |
| Armado de examen (10 preguntas) | ~30–45 min | < 5 min (generación + revisión) | Tiempo desde "generar evaluación" hasta `APPROVED` |
| Retrabajo de RR. HH. en formato/carga | 100 % de las evaluaciones | 0 % | Evaluaciones aprobadas sin edición manual externa |
| Apuntes con resumen y tags | 0 % (dispersos en chats/Drive) | 100 % de los apuntes guardados | `notes.summary IS NOT NULL AND notes.tags_json IS NOT NULL` |
| Evaluaciones con control humano | Sin trazabilidad | 100 % en estado `DRAFT` hasta aprobación | `quizzes.status` + `quizzes.approved_at` |

## 4. Hipótesis

> Si centralizamos los apuntes en una sola app y delegamos a la IA el resumen, el etiquetado y el borrador de evaluaciones —manteniendo siempre la aprobación humana— entonces el tiempo de organización de apuntes y de armado de exámenes se reduce en más del 80 %, y RR. HH. deja de ser un cuello de botella en la publicación de evaluaciones.

Supuestos a validar:

- La calidad del resumen y de las preguntas generadas por MiniMax es suficiente para que el docente solo ajuste, no reescriba.
- Los docentes confían en un flujo con revisión explícita antes de aprobar.
- El contenido de los apuntes cabe en el límite de contexto del modelo sin requerir fragmentación compleja.

## 5. Alcance del MVP

### Incluido

- CRUD de **cursos** (`courses`) y **apuntes** (`notes`) con texto pegado o extraído de PDF.
- **Resumen y tags automáticos** del apunte al crearlo, vía `AiService`.
- **Generación de evaluaciones** (`quizzes` + `quiz_questions`): opción múltiple (`MCQ`) y verdadero/falso (`TF`) con justificación, dificultad `BASIC` / `INTERMEDIATE` / `ADVANCED`.
- **Flujo de aprobación humana**: toda evaluación nace `DRAFT` y solo pasa a `APPROVED` por acción explícita del usuario.
- **Frontend Angular**: listado de cursos y apuntes, detalle del apunte con resumen/tags, vista de evaluación con edición y botón de aprobar.
- **Backend NestJS** con TypeORM (`synchronize: false`), DTOs validados con `class-validator`.
- **Modo mock de IA** controlado por `AI_MOCK=true` en `.env`, para probar sin consumir créditos.

### Fuera de alcance (v1)

- Búsqueda semántica, embeddings o base vectorial.
- Autenticación/autorización compleja, roles y permisos granulares.
- Integración con Google Forms, LMS externos o exportación a otros formatos.
- Corrección automática de exámenes o calificación de respuestas de alumnos.
- Carga masiva de archivos, OCR avanzado y procesamiento asíncrono con colas.
- Versionado de evaluaciones, historial de cambios y auditoría detallada.
- Analítica avanzada o panel de métricas de negocio.

## 6. Checklist de tareas

### Outcome 1 — Apuntes con resumen y tags en MySQL

- [x] Levantar MySQL 8.0 en Docker (puerto `3307`) y aplicar `implementacion/schema.sql`.
- [x] Configurar conexión TypeORM en NestJS con `synchronize: false`.
- [x] Crear entidades `Course` y `Note` mapeadas a `courses` y `notes`.
- [x] Implementar `NotesModule`: servicio, controlador y DTOs (`CreateNoteDto` con `courseId`, `title`, `sourceType`, `rawText`).
- [x] Implementar `AiService` con `summarizeAndTag(rawText)` y rama mock activada por `AI_MOCK=true`.
- [x] Endpoint `POST /notes` que guarde el apunte, llame a `AiService` y persista `summary` + `tags_json`.
- [x] Endpoint `POST /notes/upload` (multipart) que valida el archivo, extrae el texto del PDF con `pdf-parse` y persiste el apunte con `sourceType: 'PDF'` reutilizando `NotesService` + `AiService`.
- [x] Rechazo con `400 Bad Request` cuando el PDF no tiene texto extraíble (escaneo) o no es un PDF válido.
- [x] Endpoints `GET /courses`, `GET /notes?courseId=`, `GET /notes/:id`.
- [x] Frontend Angular: servicio HTTP, listado de cursos, formulario de nuevo apunte y detalle con resumen y tags.
- [x] Frontend Angular: carga real de archivos PDF desde la PC (`input type="file"`) cuando el origen es PDF.
- [x] Verificación: crear un apunte y comprobar en MySQL que `summary` y `tags_json` no son `NULL`.
- [x] Verificación: subir un PDF con texto y comprobar en MySQL `source_type = 'PDF'` con `summary` y `tags_json` no nulos.

### Outcome 2 — Generación y aprobación de evaluaciones con MiniMax / mock

> Nota: en este Outcome la calificación del quiz (`POST /quizzes/:id/submit`) se calcula en memoria y se devuelve en la respuesta, sin tabla de intentos ni persistencia; el estado `DRAFT` → `APPROVED` de `quizzes` se mantiene sin cambios.

- [x] Crear entidades `Quiz` y `QuizQuestion` mapeadas a `quizzes` y `quiz_questions`.
- [x] Implementar `QuizzesModule`: servicio, controlador y DTOs (`CreateQuizDto` con `noteId`, `title`, `difficulty`, `questionCount`).
- [x] Implementar `AiService.generateQuiz(rawText, difficulty, questionCount)` con salida estructurada (preguntas `MCQ`/`TF`, `correctAnswer`, `justification`).
- [x] Endpoint `POST /quizzes` que cree la evaluación siempre en estado `DRAFT` con sus preguntas (`order_index`).
- [x] Endpoint `PATCH /quizzes/:id` para editar título, dificultad y preguntas del borrador.
- [x] Endpoint `PATCH /quizzes/:id/approve` que pase a `APPROVED` y setee `approved_at`.
- [x] Endpoints `GET /quizzes?noteId=` y `GET /quizzes/:id`.
- [x] Frontend Angular: pantalla de generación desde un apunte, vista de revisión editable y botón "Aprobar" con confirmación.
- [x] Verificación: generar una evaluación en modo mock, editarla, aprobarla y comprobar `status = 'APPROVED'` y `approved_at` en MySQL.

### Transversal

- [x] `.env.example` con variables de DB, `AI_MOCK` y credenciales de MiniMax (sin commitear `.env`).
- [x] Validación de DTOs y manejo de errores HTTP en el backend.
- [x] CORS configurado entre frontend y backend.
- [x] Prueba manual end-to-end de ambos outcomes con `AI_MOCK=true`.
