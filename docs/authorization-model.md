# Modelo propuesto de roles y permisos

**Estado:** base inicial implementada en la rama `feature/authorization-foundation`, pendiente de CI y revisión.  
**Alcance:** estructura de autorización del panel administrativo. Los módulos de actividades, solicitudes, contenidos y calendario todavía no están implementados ni protegidos.

## 1. Objetivo

Separar tres conceptos:

- **Usuario:** identidad que inicia sesión. La entidad `User` existente se conserva.
- **Rol:** conjunto de permisos que representa una responsabilidad dentro de la organización.
- **Asignación de rol:** indica qué rol tiene un usuario y en qué ámbito puede ejercerlo.

Un usuario podrá tener varios roles y varias asignaciones, incluso en departamentos diferentes. No se crearán cuentas duplicadas para una persona que participe en más de un área.

## 2. Estrategia de autorización

Se propone RBAC con alcance por departamento:

1. Los permisos atómicos describen acciones sobre recursos.
2. Los roles agrupan esos permisos.
3. Cada asignación tiene alcance global o está limitada a un departamento.
4. Para acceder a un registro, el backend valida el permiso y el departamento al que realmente pertenece ese registro.
5. La política es denegar por defecto cuando no existe una concesión explícita.

El alcance no se tomará de un identificador enviado por el frontend. Se resolverá a partir de la asignación del usuario y del registro consultado.

### Tipos de alcance

| Alcance | Significado |
|---|---|
| Global | La asignación cubre la operación en todos los departamentos. |
| Departamento | La asignación solo cubre el departamento asociado a ella. |

La asignación de un rol de alcance departamental debe incluir un departamento. Los roles globales no deben llevarlo. El rol de consulta podrá admitir ambos alcances.

## 3. Roles propuestos

Los códigos son identificadores técnicos estables; los nombres visibles podrán ajustarse.

| Código | Nombre | Alcance | Responsabilidad |
|---|---|---|---|
| `system_admin` | Superadministrador | Global | Administra usuarios, roles, permisos y configuración general. |
| `communications_admin` | Administrador de Comunicaciones | Global | Coordina la operación de Comunicaciones en todos los departamentos. |
| `communications_collaborator` | Colaborador de Comunicaciones | Global | Trabaja sobre solicitudes y contenidos que tenga asignados. |
| `department_manager` | Responsable de departamento | Un departamento | Gestiona las actividades y solicitudes de su departamento. |
| `viewer` | Consulta | Global o un departamento | Consulta información permitida sin modificarla. |

### Límites importantes

- El superadministrador administra la plataforma, pero eso no habilita automáticamente el acceso a información pastoral o sensible.
- El administrador de Comunicaciones administra el flujo operativo, no la configuración de seguridad ni los roles globales.
- El colaborador de Comunicaciones no puede aprobar o publicar por el solo hecho de poder editar contenido.
- El responsable de departamento no puede consultar ni modificar datos de otro departamento.
- El rol de consulta no concede acciones de escritura.
- Una misma persona puede reunir, por ejemplo, `communications_collaborator` y `department_manager`, y las facultades se combinan respetando el alcance de cada asignación.

## 4. Catálogo inicial de permisos

Los permisos se almacenarán como claves estables con formato `recurso.acción`. Este es el catálogo inicial que se propone para los módulos operativos:

| Recurso | Permisos iniciales |
|---|---|
| Usuarios | `users.read`, `users.create`, `users.update`, `users.deactivate`, `users.assign_global_roles`, `users.assign_department_roles` |
| Departamentos | `departments.read`, `departments.create`, `departments.update` |
| Actividades | `activities.read`, `activities.create`, `activities.update`, `activities.delete` |
| Solicitudes de difusión | `diffusion_requests.create`, `diffusion_requests.read`, `diffusion_requests.triage`, `diffusion_requests.assign`, `diffusion_requests.update_status`, `diffusion_requests.close` |
| Contenidos | `content.read`, `content.create`, `content.update`, `content.delete_draft`, `content.approve`, `content.publish` |
| Calendario | `calendar.read`, `calendar.manage` |
| Campañas | `campaigns.read`, `campaigns.manage` |
| Informes | `reports.read` |

Los verbos se aplican junto con el alcance. Por ejemplo, `activities.update` no permite modificar cualquier actividad: también debe existir una asignación global válida o una asignación para el departamento dueño de esa actividad.

## 5. Matriz preliminar de responsabilidades

| Capacidad | Superadmin | Com. admin | Com. colaborador | Responsable depto. | Consulta |
|---|---:|---:|---:|---:|---:|
| Administrar usuarios y roles | Sí | No | No | No | No |
| Gestionar catálogo de departamentos | Sí | No | No | No | No |
| Consultar departamentos | Todos | Todos | No | El propio | Según alcance |
| Gestionar actividades | Todas | Todas | No | El propio | No |
| Crear solicitudes de difusión | Sí | Sí | Según asignación operativa | El propio | No |
| Clasificar y asignar solicitudes | Sí | Sí | No, salvo futura delegación explícita | No | No |
| Trabajar contenidos asignados | Sí | Sí | Sí | No | No |
| Aprobar y publicar contenidos | Sí | Sí | No | No | No |
| Consultar calendario y campañas | Sí | Sí | Solo lectura | No | Solo lectura según alcance |
| Consultar informes | Todos | Operativos | No | Del propio depto. | No |

Esta matriz es funcional, no una autorización para que el superadministrador publique o consulte datos sensibles sin una capacidad específica. La tabla final de permisos se traducirá a claves atómicas antes de implementar.

## 6. Modelo de datos propuesto

### `departments`

Representa cada departamento institucional. El sistema podrá alojar los 25 departamentos previstos, pero los nombres y códigos oficiales se cargarán únicamente desde un listado validado.

Campos propuestos:

- `id` UUID, clave primaria.
- `code` VARCHAR, código estable y único.
- `name` VARCHAR, nombre oficial.
- `description` TEXT, opcional.
- `is_active` BOOLEAN.
- `created_at`, `updated_at`.

### `roles`

- `id` UUID.
- `code` VARCHAR único e inmutable (por ejemplo, `department_manager`).
- `name` VARCHAR.
- `description` TEXT.
- `scope_type` con valores `global`, `department` o `global_or_department`.
- `is_system` BOOLEAN para identificar roles administrados por el sistema.
- Timestamps.

### `permissions`

- `id` UUID.
- `code` VARCHAR único (por ejemplo, `diffusion_requests.assign`).
- `description` TEXT.
- `resource` y `action` para facilitar consulta y documentación.
- Timestamps.

El catálogo de permisos será controlado por el código y aplicado mediante seeds idempotentes. No se propone que el panel permita inventar permisos arbitrarios en tiempo de ejecución.

### `role_permissions`

Relación muchos-a-muchos entre roles y permisos:

- `role_id` FK a `roles`.
- `permission_id` FK a `permissions`.
- PK compuesta `(role_id, permission_id)`.

### `user_role_assignments`

Vincula un usuario con un rol dentro de un alcance específico:

- `id` UUID.
- `user_id` FK a `users`.
- `role_id` FK a `roles`.
- `department_id` FK a `departments`, nullable solo para asignaciones globales.
- `granted_by_user_id` FK a `users`, nullable únicamente para una asignación inicial controlada.
- `granted_at` TIMESTAMPTZ.
- `expires_at` TIMESTAMPTZ, nullable.
- `revoked_at` TIMESTAMPTZ, nullable.
- Timestamps.

Las asignaciones se revocarán, no se borrarán físicamente, para preservar el historial. Se crearán índices para buscar asignaciones activas por usuario y alcance, y restricciones para evitar asignaciones activas duplicadas.

## 7. Reglas de autorización en NestJS

Se propone crear un módulo independiente de autorización, sin trasladar lógica de permisos al módulo de autenticación.

Flujo de una petición protegida:

1. `JwtAuthGuard` valida token y sesión, como ya hace actualmente.
2. Un decorador como `@RequirePermissions('diffusion_requests.assign')` declara el permiso requerido por el endpoint.
3. `PermissionsGuard` valida permisos globales declarados por el endpoint.
4. Para recursos departamentales, el servicio del dominio llama a `AuthorizationService.assertPermissions` con el departamento real obtenido del registro en la base de datos.
5. El repositorio aplica los filtros de alcance en las consultas; no se toma el departamento desde el navegador ni se recuperan datos de todos los departamentos para filtrarlos después.

La base inicial ya incluye `AuthorizationModule`, `AuthorizationRepository`, `AuthorizationService`, `@RequirePermissions` y `PermissionsGuard`. El guard global no sustituye las comprobaciones de departamento del servicio del dominio. Las comprobaciones de asignación individual de solicitudes o contenidos también deberán realizarse en sus respectivos servicios cuando esos módulos existan.

Los controladores solo declaran guardias y delegan. La evaluación de permisos vive en el módulo de autorización; las reglas de pertenencia a un departamento y las consultas permanecen en los servicios y repositorios del dominio correspondiente.

### Cambios en autenticación

- Se conserva `User`, `AuthSession`, los endpoints y la rotación actual de refresh tokens.
- No se guardarán roles ni permisos en el JWT.
- Las asignaciones se consultarán desde la base de datos, de modo que una revocación surta efecto en las siguientes peticiones sin esperar el vencimiento del token.
- El endpoint `GET /api/v1/auth/me` podrá devolver un resumen seguro de roles, alcances y permisos efectivos para que el frontend adapte la interfaz. Esto no reemplaza las comprobaciones del backend.

## 8. Privacidad y datos sensibles

Los pedidos de oración, acompañamiento pastoral y otros formularios con información sensible deben pertenecer a un dominio de autorización separado.

No deben quedar accesibles por permisos generales como `reports.read`, `departments.read` o por el rol de superadministrador de manera implícita. Cuando se diseñe ese módulo se definirán permisos específicos, responsables autorizados, trazabilidad y retención de datos.

## 9. Alta inicial y administración

El comando actual de creación del primer usuario deberá evolucionar de forma controlada para evitar que exista una cuenta autenticada sin capacidad administrativa inicial.

El comando interno `user:create-initial`, no expuesto por HTTP, crea el primer usuario y le asigna `system_admin` dentro de una misma transacción, únicamente cuando la tabla de usuarios está vacía. La migración también asigna ese rol si encuentra exactamente un usuario previo sin asignaciones, para conservar el acceso de la instalación inicial. No habrá registro público ni posibilidad de que un usuario se otorgue roles a sí mismo.

Los cambios de roles y asignaciones deberán quedar auditados: actor, usuario afectado, rol, alcance, fecha y acción (otorgamiento o revocación).

## 10. Orden de implementación propuesto

1. Validar esta matriz de roles y permisos.
2. Crear migración y entidades de departamentos, roles, permisos y asignaciones.
3. Incorporar seeds idempotentes para roles y permisos del sistema.
4. Implementar `AuthorizationModule`, servicio de evaluación, decorador y guardia.
5. Integrar el alta inicial con la asignación segura de `system_admin`.
6. Crear pruebas unitarias y de integración para alcance global, alcance departamental, revocación, expiración y denegación por defecto.
7. Recién entonces proteger los módulos de actividades, solicitudes, contenidos y calendario.

No se debe habilitar el panel administrativo hasta que existan asignaciones válidas y las rutas estén protegidas.

## 11. Criterios adoptados para la primera implementación

- Se permiten varios responsables activos en un mismo departamento. La base no limita el número de responsables.
- El colaborador de Comunicaciones no recibe `content.approve` ni `content.publish`.
- El rol Consulta solo tiene lectura de información operativa no sensible. El alcance global o departamental se controla desde el backend.
- No se cargan nombres ni códigos de los 25 departamentos hasta recibir el catálogo institucional validado.
- Los permisos sensibles no forman parte del catálogo inicial. El rol `system_admin` no obtiene acceso implícito a futuros permisos sensibles.
- La comprobación de que una solicitud o contenido esté asignado al colaborador se implementará en el servicio del dominio correspondiente. El guard de permisos, por sí solo, no valida la asignación individual.

Estos criterios son la base de trabajo inicial; no habilitan por sí mismos las rutas de los módulos de negocio ni constituyen una autorización para exponer información sensible.
