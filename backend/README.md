# Backend

API REST con NestJS, TypeScript, PostgreSQL y TypeORM.

## Requisitos

- Node.js 24.22.3 (ver `.nvmrc` en la raíz).
- PostgreSQL instalado y en ejecución.
- Una base PostgreSQL creada para el proyecto.
- Variables de entorno configuradas en `.env`.

## Preparar el entorno local

Desde la carpeta `backend`:

```powershell
Copy-Item .env.example .env
npm install
```

Editar `.env` y configurar:

- `DATABASE_URL`: conexión a la base PostgreSQL que ya debe existir.
- `AUTH_ACCESS_TOKEN_SECRET` y `AUTH_REFRESH_TOKEN_SECRET`: dos secretos distintos, aleatorios y de al menos 32 caracteres.
- `CORS_ORIGIN`: origen del frontend local.

Para generar secretos desde una terminal con OpenSSL:

```bash
openssl rand -base64 48
```

## Base de datos y migraciones

Hay dos pasos distintos:

1. **Crear la base PostgreSQL vacía:** se hace una sola vez desde pgAdmin o desde la herramienta de administración de PostgreSQL. Por ejemplo, el nombre local sugerido es `iglesia_comunicaciones`.
2. **Crear las tablas y cargar el catálogo inicial:** se hace mediante las migraciones de TypeORM.

La aplicación no crea automáticamente la base PostgreSQL ni modifica el esquema al iniciar. `synchronize` y `migrationsRun` permanecen desactivados para evitar cambios inesperados.

Cuando la conexión esté configurada y se autorice preparar el entorno:

```powershell
npm run migration:run
npm run start:dev
```

La primera migración crea las tablas de autenticación; la siguiente incorpora departamentos, roles, permisos y asignaciones. No ejecutar estos comandos hasta que la base y las variables estén verificadas.

La comprobación de salud está disponible en `GET /api/v1/health`. Swagger se sirve en `/api/docs` cuando está habilitado.

## Autenticación inicial

- `POST /api/v1/auth/login`: inicia sesión.
- `POST /api/v1/auth/refresh`: rota el refresh token.
- `POST /api/v1/auth/logout`: revoca la sesión.
- `GET /api/v1/auth/me`: devuelve el usuario autenticado.

Los tokens se entregan únicamente en cookies `httpOnly`; el refresh token se almacena en la base de datos como hash y se rota en cada renovación. Las cookies usan `Secure` en producción y validación estricta del encabezado `Origin` en operaciones de sesión. `AUTH_COOKIE_SAME_SITE` admite `strict`, `lax` o `none`: usar `none` únicamente si frontend y API quedan en sitios distintos y siempre con HTTPS.

No existe registro público. Una vez aplicadas las migraciones, el primer usuario se crea de forma controlada y recibe el rol inicial `system_admin` dentro de la misma transacción:

```powershell
$env:INITIAL_USER_EMAIL="correo@dominio.com"
$env:INITIAL_USER_DISPLAY_NAME="Nombre y apellido"
$env:INITIAL_USER_PASSWORD="una-clave-larga-y-unica"
npm run user:create-initial
```

La contraseña debe tener entre 14 y 128 caracteres. El comando se niega a crear otra cuenta si ya existe un usuario. No cargar contraseñas ni secretos reales en el repositorio.

## Administración de usuarios

Los endpoints administrativos requieren una sesión autenticada y verifican permisos en el backend:

- `GET /api/v1/admin/users`: listado paginado; admite `page`, `pageSize` y `search`.
- `POST /api/v1/admin/users`: crea una cuenta con correo, nombre y contraseña inicial.
- `PATCH /api/v1/admin/users/:userId`: actualiza correo o nombre.
- `POST /api/v1/admin/users/:userId/deactivate`: desactiva la cuenta y revoca sus sesiones.
- `POST /api/v1/admin/users/:userId/activate`: reactiva la cuenta; no restaura sesiones anteriores.
- `GET /api/v1/admin/roles`: consulta los roles del sistema y sus permisos.
- `GET /api/v1/admin/departments`: consulta departamentos activos.
- `GET /api/v1/admin/users/:userId/roles`: consulta asignaciones del usuario.
- `POST /api/v1/admin/users/:userId/roles`: asigna un rol global o departamental.
- `DELETE /api/v1/admin/users/:userId/roles/:assignmentId`: revoca una asignación sin borrarla.

Las contraseñas iniciales deben tener entre 14 y 128 caracteres. Nunca se devuelve el hash ni la contraseña. Los cambios de cuentas y asignaciones se registran en `user_management_audit_logs`. El backend impide desactivar o revocar la última asignación de superadministrador activo y no permite desactivar la propia cuenta.

La asignación departamental comprueba el permiso contra el departamento solicitado y verifica que el departamento exista y esté activo. Los endpoints de negocio deberán seguir validando el departamento real del recurso; estos endpoints administrativos no reemplazan esa comprobación.

Para habilitar esta funcionalidad en una base nueva será necesario aplicar, en orden, las migraciones de autenticación, autorización y auditoría de administración. Ninguna se ejecuta automáticamente al iniciar la API.

## Comandos de calidad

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

La autorización se organiza en un módulo separado de autenticación. Los permisos se consultan en base de datos y el acceso departamental debe validarse usando el departamento real del recurso en los servicios de dominio. Los formularios y datos pastorales o sensibles requieren controles específicos y no quedan habilitados por los roles operativos iniciales.

No se habilita `synchronize`. Los cambios de esquema se gestionan mediante migraciones revisadas.
