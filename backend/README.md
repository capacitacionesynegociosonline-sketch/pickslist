# Backend - Bajos Placeres MVP

API NestJS para autenticacion con JWT, roles (ADMIN/USER), gestion de jornadas y predicciones deportivas.

## Stack

- NestJS
- Prisma ORM
- PostgreSQL
- JWT + Passport
- class-validator

## Arquitectura

Separacion modular por capas:

- Controllers: exponen endpoints HTTP
- Services: reglas de negocio
- Repositories: acceso a datos (users)
- PrismaService: cliente de base de datos centralizado
- Guards/Decorators: auth y autorizacion por rol

Estructura principal:

- src/auth
- src/users
- src/jornadas
- src/predictions
- src/common
- src/prisma

## Variables de entorno

1. Copia .env.example a .env
2. Ajusta credenciales de PostgreSQL

```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/bajos_placers?schema=public"
JWT_SECRET="super-secret-key"
JWT_EXPIRES_IN="1d"
PORT=3000
FRONTEND_URL="http://localhost:3001"
```

## Instalacion y ejecucion

```bash
npm install
npm run db:up
npx prisma generate
npm run db:migrate
npm run db:seed
npm run start:dev
```

Si falla migrate con P1001, verifica que PostgreSQL este corriendo en localhost:5432.

## Base de datos local con Docker

Se agrego una imagen local de PostgreSQL con Dockerfile y compose.

```bash
# levantar postgres
npm run db:up

# ver logs
npm run db:logs

# bajar postgres
npm run db:down
```

Credenciales por defecto del contenedor:

- host: localhost
- port: 5432
- user: postgres
- password: postgres
- database: bajos_placers

## Seed inicial para pruebas

El seed crea datos base de forma idempotente:

- admin: admin@demo.com / 123456
- user: user@demo.com / 123456
- jornada de hoy con isAvailable=true
- 2 predicciones de ejemplo para hoy

Ejecutar seed:

```bash
npm run db:seed
```

## Endpoints principales

### Auth

- POST /auth/register
- POST /auth/login

Request register/login:

```json
{
  "email": "admin@demo.com",
  "password": "123456"
}
```

Response:

```json
{
  "user": {
    "id": 1,
    "email": "admin@demo.com",
    "role": "USER"
  },
  "accessToken": "..."
}
```

### Predicciones (solo ADMIN)

- POST /predictions
- Headers: Authorization: Bearer <token>

Request:

```json
{
  "sportType": "futbol",
  "match": "Barcelona vs Real Madrid",
  "betType": "ganador local",
  "odds": 1.85,
  "date": "2026-03-21",
  "betLink": "https://casa-apuestas.com/pick/123",
  "result": "PENDING"
}
```

Nota: la jornada del dia se crea automaticamente si no existe.

### Jornada diaria (USER o ADMIN autenticado)

- GET /jornadas/today
- Headers: Authorization: Bearer <token>

Regla: solo devuelve predicciones cuando la jornada del dia esta isAvailable=true. Si no esta disponible, retorna lista vacia.

### Publicar jornada (solo ADMIN)

- PATCH /jornadas/:id/availability
- Headers: Authorization: Bearer <token>

Request:

```json
{
  "isAvailable": true
}
```
