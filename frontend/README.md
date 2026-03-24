# Frontend - Bajos Placeres MVP

Cliente Next.js para autenticacion y visualizacion de pronosticos del dia.

## Stack

- Next.js (App Router)
- React + TypeScript
- CSS Modules

## Variables de entorno

1. Copia .env.example a .env.local
2. Define la URL del backend

```
NEXT_PUBLIC_API_URL="http://localhost:3000"
```

## Ejecutar en desarrollo

```bash
npm install
npm run dev
```

App por defecto en http://localhost:3001 (si el puerto 3000 esta ocupado por backend).

## Flujo del MVP

1. Registrar usuario o iniciar sesion con email/password.
2. Recibir y usar JWT en memoria.
3. Click en "Ver pronosticos de hoy".
4. Mostrar loading mientras consulta GET /jornadas/today.
5. Renderizar predicciones solo si la jornada esta disponible.

## Pantalla implementada

- Registro
- Login
- Boton de consulta diaria
- Estado loading
- Manejo de error de API
- Cards de predicciones con link directo de apuesta
