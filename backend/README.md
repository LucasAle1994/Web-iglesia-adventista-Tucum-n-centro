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
- `CORS_ORIGIN`: origen exacto del frontend local.
- `INITIAL_USER_EMAIL`, `INITIAL_USER_DISPLAY_NAME` y `INITIAL_USER_PASSWORD`: credenciales para crear el primer superadministrador. La contraseña debe tener entre 14 y 128 caracteres.

Para generar secretos desde PowerShell con Node.js:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64'))"
```

Ejecutar el comando dos veces y usar un valor distinto en cada variable JWT.

## Base de datos y migraciones

Hay dos pasos distintos:

1. **Crear la base PostgreSQL vacía:** se hace una sola vez desde pgAdmin o desde la herramienta de administración de PostgreSQL. Por ejemplo, el nombre local sugerido es `iglesia_comunicaciones`.
2. **Crear las tablas y cargar el catálogo inicial:** se hace mediante las migraciones de TypeORM.

La aplicación no crea automáticamente la base PostgreSQL. La base vacía debe existir antes de ejecutar cualquier comando. El esquema se administra con migraciones; no se debe usar `synchronize: true` como sustituto de ellas.

La configuración de NestJS mantiene `synchronize: true` únicamente como paso temporal de verificación para la primera puesta en marcha local. La secuencia acordada es:

1. Crear la base vacía desde pgAdmin o PostgreSQL.
2. Verificar `DATABASE_URL` y los secretos en `.env`.
3. Ejecutar todas las migraciones, que crean las tablas y cargan los permisos, roles y departamentos oficiales.
4. Revisar la diferencia entre entidades y base con `npm run schema:log`. Si devuelve sentencias SQL pendientes, detenerse y corregir la diferencia antes de iniciar la API con sincronización.
5. Con el esquema alineado, iniciar una vez la API con `synchronize: true` para comprobar el arranque local.
6. Cambiar inmediatamente `synchronize` a `false` y reiniciar la API. No dejar sincronización automática habilitada como configuración permanente.

```powershell
npm run migration:run
npm run schema:log
npm run start:dev
```

La secuencia actual contiene nueve migraciones: autenticación, autorización y roles, auditoría de usuarios, ampliación del directorio de departamentos, catálogo oficial de departamentos, solicitudes de difusión esquema completo de actividades/calendario/adjuntos/historial los índices de consulta de permisos por rol y la alineación de acciones referenciales de sus claves foráneas. No ejecutar migraciones hasta que la base y las variables estén verificadas. TypeORM no crea la propia base de datos, solo sus tablas y objetos internos.

La comprobación de salud está disponible en `GET /api/v1/health`. Swagger se sirve en `/api/docs` cuando está habilitado.

## Autenticación inicial

- `POST /api/v1/auth/login`: inicia sesión.
- `POST /api/v1/auth/refresh`: rota el refresh token.
- `POST /api/v1/auth/logout`: revoca la sesión.
- `GET /api/v1/auth/me`: devuelve el usuario autenticado.

Los tokens se entregan únicamente en cookies `httpOnly`; el refresh token se almacena en la base de datos como hash y se rota en cada renovación. Las cookies usan `Secure` en producción y validación estricta del encabezado `Origin` en operaciones de sesión. `AUTH_COOKIE_SAME_SITE` admite `strict`, `lax` o `none`: usar `none` únicamente si frontend y API quedan en sitios distintos y siempre con HTTPS.

No existe registro público. Una vez aplicadas todas las migraciones, el primer usuario se crea de forma controlada y recibe el rol inicial `system_admin` dentro de la misma transacción:

```powershell
npm run user:create-initial
```

El comando toma el email, nombre y contraseña de las variables `INITIAL_USER_EMAIL`, `INITIAL_USER_DISPLAY_NAME` e `INITIAL_USER_PASSWORD` del archivo `.env`. Se niega a crear otra cuenta si ya existe un usuario. No cargar contraseñas ni secretos reales en el repositorio.

**Importante:** `.env` contiene secretos y credenciales locales. No debe subirse a Git. El repositorio solo contiene `.env.example` con valores de ejemplo o campos vacíos.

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

Para habilitar esta funcionalidad en una base nueva será necesario aplicar, en orden, todas las migraciones. Ninguna se ejecuta automáticamente al iniciar la API.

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

`synchronize` debe quedar en `false` después de la comprobación inicial. Los cambios posteriores de esquema se gestionan exclusivamente mediante migraciones revisadas.
