# AGENTS.md — academia_ia

## Contexto del proyecto
MVP de un **Hub de Academia Interna con IA** para el Track #2 de Dicsys Core.
Stack obligatorio: Angular (frontend), NestJS (backend), MySQL en Docker (puerto 3307), MiniMax API (con modo mock por `.env`).

## Estructura del repositorio
- `descripcion/` → Documentación del caso de uso, ODD y métricas.
- `implementacion/schema.sql` → Esquema oficial MySQL (`synchronize: false` en TypeORM).
- `implementacion/backend/` → API NestJS.
- `implementacion/frontend/` → App Angular.

## Reglas de trabajo (ODD)
1. Antes de escribir código, leer `descripcion/odd-academia-ia.md` y proponer un plan breve (checklist de archivos).
2. No agregar dependencias ni funcionalidades fuera del alcance del MVP (no usar vectores, no auth compleja, no Google Forms en v1).
3. Toda llamada a IA debe pasar por `AiService` y respetar `AI_MOCK=true` para poder probar sin gastar créditos.
4. No modificar `schema.sql` ni commitear `.env` o credenciales.
5. Mantener cambios pequeños, verificables y enfocados en un solo criterio de éxito a la vez.