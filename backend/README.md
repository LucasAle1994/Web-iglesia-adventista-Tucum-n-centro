# Backend

API REST con NestJS, TypeScript, PostgreSQL y TypeORM.

## Requisitos

- Node.js 24 o superior.
- PostgreSQL disponible.
- Variables configuradas en `.env`.

## Instalación y ejecución

```bash
cp .env.example .env
# Configurar DATABASE_URL y generar dos secretos diferentes:
# openssl rand -base64 48
npm install
npm run start:dev
```

La comprobación de salud está disponible en `GET /api/v1/health`. Swagger se sirve en `/api/docs` cuando está habilitado.

## Autenticación inicial

- `POST /api/v1/auth/login`: inicia sesión.
- `POST /api/v1/auth/refresh`: rota el refresh token.
- `POST /api/v1/auth/logout`: revoca la sesión.
- `GET /api/v1/auth/me`: devuelve el usuario autenticado.

Los tokens se entregan únicamente en cookies `httpOnly`; el refresh token se almacena en la base de datos como hash y se rota en cada renovación. Las cookies usan `SameSite=Strict`, `Secure` en producción y validación estricta del encabezado `Origin` en operaciones de sesión.

No existe registro público ni se crea un usuario administrador por defecto. El alta inicial de usuarios debe hacerse mediante un procedimiento administrativo controlado antes de habilitar el panel. No cargar contraseñas ni secretos reales en el repositorio.

Antes de iniciar sesión por primera vez, ejecutar la migración de autenticación:

```bash
npm run migration:run
```

## Comandos

```bash
npm run lint
npm run typecheck
npm test
npm run test:cov
npm run build
npm run start:prod
```

## Migraciones

```bash
npm run migration:run
npm run migration:revert
```

Para generar una migración, pasar una ruta descriptiva:

```bash
npm run migration:generate -- src/database/migrations/NombreDeLaMigracion
```

## Arquitectura

Controllers delegan en services. Los services contienen la lógica de negocio y utilizan repositories para persistencia. Los repositories encapsulan las consultas TypeORM. Los DTOs validan contratos y las entities representan el esquema persistente.

No se habilita `synchronize`. Los cambios de esquema se gestionan mediante migraciones revisadas.
