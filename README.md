# Plataforma digital institucional

Monorepositorio para la web pública y el panel administrativo de Comunicaciones.

## Aplicaciones

- `frontend/`: Next.js, React, TypeScript y Tailwind CSS.
- `backend/`: NestJS, PostgreSQL y TypeORM.
- `docs/`: arquitectura y decisiones técnicas.

Cada aplicación mantiene su propio `package.json`, dependencias y `package-lock.json`. Se utiliza npm en ambas; no se agrega un gestor de monorepo.

## Requisitos

- Node.js 24.15 o superior (recomendado: 24.22.3).
- npm incluido con Node.js.
- PostgreSQL para ejecutar la API.

## Instalación

En dos terminales, una por aplicación:

```bash
cd frontend
npm install
npm run dev
```

```bash
cd backend
cp .env.example .env
# Configurar DATABASE_URL con una base PostgreSQL local
npm install
npm run start:dev
```

Frontend: http://localhost:3001 (iniciar con `npm run dev -- --port 3001`).
API: http://localhost:3000/api/v1/health.
Swagger: http://localhost:3000/api/docs cuando `SWAGGER_ENABLED=true`.

## Verificaciones

```bash
# En frontend/
npm run lint
npm run typecheck
npm run build

# En backend/
npm run lint
npm run typecheck
npm test
npm run build
```

## Estado técnico

La base de Next.js y NestJS está inicializada. El endpoint de salud es la primera ruta técnica de la API. Todavía no se cargaron datos ni contenidos institucionales reales y no se habilitaron formularios públicos, autenticación ni paneles operativos.

No publicar información doctrinal, histórica, nombres, imágenes, datos de contacto, horarios o ubicaciones sin aprobación expresa del responsable institucional y, cuando corresponda, revisión pastoral.

## Git

- `main`: versión estable.
- `develop`: integración.
- `feature/*`, `fix/*`, `chore/*`: ramas de trabajo.

Los cambios se integran mediante revisión. No se realizan merges automáticos a `main`.
