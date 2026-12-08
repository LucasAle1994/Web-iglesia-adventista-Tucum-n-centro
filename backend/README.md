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

Los tokens se entregan únicamente en cookies `httpOnly`; el refresh token se almacena en la base de datos como hash y se rota en cada renovación. Las cookies usan `httpOnly`, `Secure` en producción y validación estricta del encabezado `Origin` en operaciones de sesión. `AUTH_COOKIE_SAME_SITE` admite `strict`, `lax` o `none`: usar `none` únicamente si frontend y API quedan en sitios distintos (por ejemplo, dominios de alojamiento diferentes); en ese caso el backend fuerza `Secure`, por lo que se requiere HTTPS. Si se configuran subdominios del mismo dominio institucional, preferir `strict`.

No existe registro público ni se crea un usuario administrador por defecto. El alta del primer usuario se realiza de forma controlada y solo si la tabla está vacía:

```bash
# Primero aplicar la migración
npm run migration:run

# Definir estas variables solo para el comando (no agregarlas al repositorio)
export INITIAL_USER_EMAIL=correo@dominio.com
export INITIAL_USER_DISPLAY_NAME="Nombre y apellido"
export INITIAL_USER_PASSWORD="una-clave-larga-y-unica"
npm run user:create-initial
```

En PowerShell, definir las variables con `$env:INITIAL_USER_EMAIL="correo@dominio.com"`, `$env:INITIAL_USER_DISPLAY_NAME="Nombre y apellido"` y `$env:INITIAL_USER_PASSWORD="una-clave-larga-y-unica"` antes de ejecutar `npm run user:create-initial`.

La contraseña debe tener al menos 14 caracteres. El comando se niega a crear otra cuenta si ya existe un usuario. Este usuario inicial todavía no recibe permisos funcionales: los roles y permisos se definirán con el modelo de los departamentos antes de habilitar el panel. No cargar contraseñas ni secretos reales en el repositorio.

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
