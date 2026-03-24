# Proyecto Bajos Placeres

Plataforma web para gestión y consumo de pronósticos deportivos.

## Resumen

- Backend en NestJS + Prisma + PostgreSQL.
- Frontend en Next.js (App Router).
- Autenticación con JWT y roles (`ADMIN` / `USER`).
- Integración de compras vía webhook de Hotmart.
- Creación automática de cuenta al aprobar compra y envío de credenciales por email (Resend).

## Funcionalidades implementadas

- Panel admin para:
	- Crear pronósticos.
	- Actualizar resultado (`PENDING`, `WON`, `LOST`, `VOID`).
	- Gestionar usuarios.
- Dashboard de usuario con:
	- Búsqueda de pronósticos del día.
	- Seguimiento personal de apuestas (sí/no y monto).
	- Historial agrupado por mes.
	- Métricas globales del tipster y métricas personales.
- Lógica de publicación actual:
	- En "Buscar pronósticos" solo se muestran picks del día en estado `PENDING`.
	- Picks resueltos pasan al historial automáticamente.

## Mejoras recientes

- Correcciones de zona horaria para fechas entre admin/dashboard/backend.
- Historial cambiado de filtro por fecha a filtro por resultado (no pendientes).
- Agrupación mensual del historial con rendimiento por mes.
- UI mejorada para análisis largos: vista resumida en card y modal con texto completo.
- Configuración de `metadataBase` en Next para evitar warning de Open Graph/Twitter.

## Estructura

- `backend/`: API, auth, Prisma, webhook Hotmart, lógica de negocio.
- `frontend/`: interfaz de usuario (admin + dashboard).

## Variables de entorno importantes

### Backend

- `DATABASE_URL`
- `JWT_SECRET`
- `HOTMART_HOTTOK`
- `RESEND_KEY`
- `MAIL_FROM` (opcional)
- `FRONTEND_URL`

### Frontend

- `NEXT_PUBLIC_API_URL`
- `NEXT_PUBLIC_SITE_URL`

## Ejecución local rápida

1. Instalar dependencias en `backend/` y `frontend/`.
2. Levantar base de datos y migraciones de Prisma.
3. Ejecutar backend y frontend en modo desarrollo.

## Estado actual

Proyecto operativo con flujo completo: compra -> creación de cuenta -> acceso a picks pendientes -> historial y métricas.

