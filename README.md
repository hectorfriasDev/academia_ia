# Hub de Academia Interna con IA

MVP del Track #2 de Dicsys Core. Aplicación web **Angular + NestJS + MySQL** que centraliza apuntes y usa IA (MiniMax API) para resumirlos/etiquetarlos y generar borradores de evaluaciones.

- Documentación del caso de uso y métricas: [`descripcion/README.md`](descripcion/README.md)
- Especificación ODD: [`descripcion/odd-academia-ia.md`](descripcion/odd-academia-ia.md)
- Esquema de base de datos: [`implementacion/schema.sql`](implementacion/schema.sql)

## Requisitos previos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (o Docker Engine + Compose)
- [Node.js](https://nodejs.org/) 20+ y npm 10+
- Opcional: cliente MySQL (DBeaver, MySQL Workbench, `mysql` CLI) para inspeccionar la base

## 1. Variables de entorno

El backend y Docker Compose leen un único archivo `.env` en `implementacion/`.

```bash
cd implementacion
cp .env.example .env      # PowerShell: copy .env.example .env
```

Completar como mínimo:

| Variable | Descripción |
| :--- | :--- |
| `MYSQL_ROOT_PASSWORD` | Password de `root` del contenedor |
| `MYSQL_PASSWORD` | Password del usuario de la app |
| `DB_PASSWORD` | Debe coincidir con `MYSQL_PASSWORD` |
| `MYSQL_PORT` / `DB_PORT` | Puerto expuesto en el host (por defecto `3307`) |
| `AI_MOCK` | `true` para no llamar a la API de IA (recomendado en desarrollo) |
| `MINIMAX_API_KEY` | Solo si `AI_MOCK=false` |

`.env` está ignorado por git: nunca versionar credenciales.

## 2. Levantar la base de datos con Docker

```bash
cd implementacion
docker compose up -d
```

Esto crea el contenedor `academia_ia_mysql` (MySQL 8.0) en el puerto `3307` y ejecuta `schema.sql` automáticamente **la primera vez** que se crea el volumen.

Verificar que quedó healthy:

```bash
docker compose ps
docker compose logs -f mysql
```

Conectarse desde el host:

```bash
docker exec -it academia_ia_mysql mysql -u academia_user -p academia_ia
```

Comandos útiles:

```bash
docker compose stop        # detener sin borrar datos
docker compose down        # detener y borrar el contenedor (conserva el volumen)
docker compose down -v     # borrar también los datos (próximo arranque recrea el schema)
```

> Si se modifica `schema.sql`, hay que recrear el volumen (`docker compose down -v`) para que el script de inicialización vuelva a ejecutarse.

## 3. Backend (NestJS)

```bash
cd implementacion/backend
npm install
npm run start:dev
```

Queda disponible en `http://localhost:3000` (configurable con `PORT`). El backend busca el `.env` primero en `implementacion/backend/.env` y luego en `implementacion/.env`.

> `synchronize: false`: TypeORM no crea ni altera tablas. Todo cambio de esquema va en `implementacion/schema.sql`.

## 4. Frontend (Angular)

En otra terminal:

```bash
cd implementacion/frontend
npm install
npm start
```

Queda disponible en `http://localhost:4200`. El backend tiene CORS habilitado únicamente para ese origen y la API se consume en `http://localhost:3000` (`frontend/src/app/services/api.service.ts`).

## Resumen de servicios

| Servicio | URL / Puerto | Comando |
| :--- | :--- | :--- |
| MySQL (Docker) | `localhost:3307` | `docker compose up -d` (en `implementacion/`) |
| Backend | `http://localhost:3000` | `npm run start:dev` (en `implementacion/backend/`) |
| Frontend | `http://localhost:4200` | `npm start` (en `implementacion/frontend/`) |

## Pruebas

```bash
cd implementacion/backend && npm run test        # unitarias
cd implementacion/backend && npm run test:e2e    # e2e
cd implementacion/frontend && npm test           # Angular (Karma)
```

## Problemas frecuentes

- **`Access denied for user`**: `DB_PASSWORD` y `MYSQL_PASSWORD` deben ser iguales. Si se cambió la password después de crear el volumen, hay que recrearlo (`docker compose down -v`) o actualizar el usuario dentro del contenedor.
- **Puerto 3307 ocupado**: cambiar `MYSQL_PORT` y `DB_PORT` en `.env` y volver a levantar el contenedor.
- **`Unknown database` / tablas vacías**: el script de init solo corre con el volumen vacío. Usar `docker compose down -v && docker compose up -d`.
- **Textos con caracteres rotos**: el contenedor fuerza `utf8mb4`; verificar que el cliente use `utf8mb4` al importar datos.
- **Errores de IA**: con `AI_MOCK=true` no se consume la API. Para usar MiniMax real, completar `MINIMAX_API_KEY`, `MINIMAX_REGION` y `MINIMAX_BASE_URL`, y poner `AI_MOCK=false`.
