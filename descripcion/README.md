# Hub de Academia Interna con IA

## Problema
En las academias internas, los apuntes quedan dispersos entre chats y Drive sin estructura. Además, los profesores redactan las evaluaciones y se las pasan a RR. HH. para que les dé formato y las cargue manualmente, generando demoras y retrabajo.

## Solución (MVP)
Aplicación web en **Angular + NestJS + MySQL** que centraliza apuntes y usa IA (**MiniMax API**) para:
1. Resumir y etiquetar automáticamente cada apunte subido.
2. Generar borradores de evaluaciones (opción múltiple y V/F con justificación) listos para revisión y aprobación humana (`DRAFT` → `APPROVED`).

## Métricas ODD (línea base vs. objetivo)
| Métrica | Actual (manual) | Objetivo (MVP con IA) |
| :--- | :--- | :--- |
| Organización y resumen de un apunte | ~15–20 min | < 1 min |
| Armado de examen (10 preguntas) | ~30–45 min | < 5 min (generación + revisión) |

## Stack
- **Frontend:** Angular
- **Backend:** NestJS (TypeORM + class-validator)
- **Base de datos:** MySQL 8.0 (Docker, puerto `3307`)
- **IA:** MiniMax API (con flag `AI_MOCK=true` para pruebas)

## Documentación complementaria
- Bitácora técnica(Notion): [Academia IA — Documentación de Proyecto](https://app.notion.com/p/academia-IA-43c82ade197680c8b108d4d76adec1db?source=copy_link)
- Especificación ODD del repo: `descripcion/odd-academia-ia.md`