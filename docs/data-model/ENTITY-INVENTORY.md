# Inventario y diseño del modelo de datos

**Estado:** diseño inicial para revisión  
**Rama:** `develop`  
**Alcance:** plataforma digital del Ministerio de Comunicaciones de la Iglesia Adventista de Tucumán Centro  
**Motor:** PostgreSQL + TypeORM

Este documento distingue las entidades que ya existen en el backend de las entidades propuestas para completar el dominio. Las propuestas no se consideran implementadas hasta que tengan entidad, restricciones, repositorio/servicio cuando corresponda, pruebas y revisión.

## 1. Criterios de diseño

1. PostgreSQL será la fuente de verdad. Las relaciones se expresan mediante claves foráneas reales; no se aceptan referencias simuladas sólo desde el frontend.
2. Las entidades se organizan por dominio y no por pantalla.
3. Una **actividad** es un evento organizado por un departamento. Una **solicitud de difusión** es un pedido de trabajo enviado a Comunicaciones. Son conceptos distintos y mantienen ciclos de vida separados.
4. Las fechas operativas se almacenan como `timestamptz`; las fechas civiles sin hora, como vencimientos o fechas deseadas, pueden usar `date`.
5. Los registros históricos relevantes se desactivan, archivan o revocan; no se borran en cascada cuando eso destruiría trazabilidad.
6. Las entidades sensibles tienen separación de acceso en el backend. Que un usuario sea `system_admin` no le concede automáticamente acceso a datos pastorales o privados.
7. Los archivos binarios no se guardan en PostgreSQL. Se guardan en un proveedor de almacenamiento (previsto: Cloudinary) y la base conserva metadatos y referencias.
8. No se habilitará `synchronize: true`. El esquema se crea mediante migración versionada y revisada.
9. Los nombres oficiales de departamentos son los 25 ya definidos por la iglesia; no se agregan departamentos inventados.
10. No se implementa todavía integración externa de calendario, correo, WhatsApp ni automatizaciones.

## 2. Entidades existentes en el backend

Estas entidades ya están presentes en `develop`:

| Entidad | Tabla | Propósito y relaciones |
|---|---|---|
| `User` | `users` | Cuenta interna. Referenciada por sesiones, asignaciones de roles, solicitudes y auditoría. |
| `AuthSession` | `auth_sessions` | Sesiones y refresh token rotativo asociadas a un usuario. |
| `Department` | `departments` | Catálogo de los 25 departamentos; conserva datos de contacto e internos. |
| `Role` | `roles` | Catálogo de roles del sistema. |
| `Permission` | `permissions` | Catálogo de permisos y relación con roles. |
| `UserRoleAssignment` | `user_role_assignments` | Asignación global o departamental de un rol a un usuario; conserva otorgamiento y revocación. |
| `DiffusionRequest` | `diffusion_requests` | Solicitud de difusión de un departamento, creada por un usuario y opcionalmente asignada a un colaborador. |
| `Activity` | `activities` | Evento organizado por un departamento, creado por un usuario y con responsable interno opcional; puede archivarse sin borrar su historial. |
| `UserManagementAuditLog` | `user_management_audit_logs` | Auditoría de operaciones administrativas sobre cuentas y asignaciones de roles. |

### Observaciones sobre lo existente

- Las asignaciones departamentales apuntan a `Department`; el alcance se determina en backend consultando el recurso real.
- Las solicitudes tienen estado y tipo controlados, departamento obligatorio, creador obligatorio y asignación opcional.
- La auditoría de usuarios no reemplaza una futura auditoría de otros dominios. No se debe convertir en un registro genérico sin revisar primero su contrato actual.
- Las migraciones actuales existen en el repositorio, pero no se ha conectado ni inicializado una base PostgreSQL real.

## 3. Entidades propuestas para completar el modelo

### 3.1 Actividades

| Entidad | Tabla propuesta | Campos/relaciones principales |
|---|---|---|
| `Activity` | `activities` | UUID, departamento, creador, responsable opcional, título, descripción, categoría libre, estado, inicio y fin, ubicación, visibilidad, notas internas, archivado y timestamps. |

Relaciones:
- Un departamento tiene muchas actividades.
- Un usuario crea muchas actividades.
- Una actividad puede tener un responsable interno.
- Una actividad puede vincularse opcionalmente a un evento del calendario.

Decisiones:
- No duplicar una actividad creando también una solicitud de difusión.
- La actividad pertenece a un departamento; una solicitud de difusión asociada, si se incorpora, será un vínculo explícito y opcional, no una equivalencia.
- Estados implementados: `planned`, `confirmed`, `completed` y `cancelled`. Transiciones: `planned` → `confirmed` o `cancelled`; `confirmed` → `completed` o `cancelled`; los estados finales no se reabren desde este módulo.
- La categoría es texto libre para no imponer una clasificación institucional todavía no definida. La visibilidad admite `internal` y `public`; el valor `public` queda como dato de publicación futura y no publica por sí solo en la web.
- Las notas internas sólo se incluyen en la respuesta para usuarios con permiso `activities.update` sobre el departamento real de la actividad.
- El archivado es lógico (`archived_at`); no se borra físicamente la actividad.
- El módulo backend implementa `GET /api/v1/admin/activities`, `GET /api/v1/admin/activities/departments` (departamentos donde el usuario puede crear), `POST /api/v1/admin/activities`, `GET /api/v1/admin/activities/:activityId`, `PATCH /api/v1/admin/activities/:activityId` y `DELETE /api/v1/admin/activities/:activityId` (archivado). No se añade migración incremental; la tabla se incluirá en el baseline PostgreSQL.
- No se crea todavía una tabla de participantes: primero se confirma si se necesitan participantes con cuenta, invitados externos o ambos.

### 3.2 Calendario y recordatorios

| Entidad | Tabla propuesta | Campos/relaciones principales |
|---|---|---|
| `CalendarEvent` | `calendar_events` | UUID, título, descripción, inicio/fin, todo el día, ubicación, categoría, creador, estado y timestamps; vínculo opcional a una actividad o solicitud de difusión. |
| `CalendarEventReminder` | `calendar_event_reminders` | UUID, evento, usuario destinatario, momento programado, estado programado/cancelado y timestamps. |

Relaciones:
- Un evento puede tener varios recordatorios.
- Un usuario puede recibir varios recordatorios.
- Un evento puede estar relacionado con una actividad, campaña, solicitud o contenido.
- El evento también puede ser independiente (por ejemplo, una fecha institucional).

Reglas:
- Evitar asociaciones polimórficas sin FK. Los vínculos opcionales se modelarán con columnas FK explícitas y una restricción que impida asociar un evento a más de un objeto de origen a la vez.
- Los recordatorios internos no implican envío de correo o mensajes externos.
- La zona horaria de visualización será configurable para la aplicación; PostgreSQL almacenará instantes con zona (`timestamptz`).

### 3.3 Campañas

| Entidad | Tabla propuesta | Campos/relaciones principales |
|---|---|---|
| `Campaign` | `campaigns` | UUID, nombre, objetivo, descripción, estado, fecha de inicio/fin, responsable, creador, notas internas, timestamps. |
| `CampaignDepartment` | `campaign_departments` | Relación N:M entre campaña y departamentos, con rol/participación opcional. |

Relaciones:
- Una campaña puede involucrar uno o varios departamentos.
- Un departamento puede participar en varias campañas.
- Una campaña puede tener muchos contenidos y eventos de calendario.
- El responsable y creador son usuarios internos.

### 3.4 Contenidos y publicaciones

| Entidad | Tabla propuesta | Campos/relaciones principales |
|---|---|---|
| `Content` | `contents` | UUID, título, resumen, cuerpo/copy, tipo, estado editorial, autor, responsable, campaña opcional, departamento solicitante opcional, fechas previstas, timestamps. |
| `MediaAsset` | `media_assets` | UUID, proveedor, identificador externo, URL segura, tipo MIME, nombre original, tamaño, dimensiones, texto alternativo, usuario que cargó, metadatos técnicos. |
| `ContentAsset` | `content_assets` | Relación entre contenido y archivo, rol del archivo (portada, adjunto, miniatura), orden y texto alternativo contextual. |
| `ContentApproval` | `content_approvals` | UUID, contenido, revisor, decisión, comentario, fecha de decisión. |
| `ContentPublication` | `content_publications` | UUID, contenido, canal, estado, fecha programada, fecha publicada, URL externa, usuario que publicó y referencia externa opcional. |

Relaciones:
- Un contenido puede tener muchos archivos y aprobaciones.
- Un archivo puede reutilizarse en más de un contenido mediante `ContentAsset`.
- Un contenido puede pertenecer a una campaña.
- Una publicación registra cada canal de salida por separado (por ejemplo, Facebook, Instagram, TikTok o YouTube).
- Las aprobaciones son registros históricos; una nueva revisión no debe borrar la anterior.

Reglas:
- Un colaborador puede preparar y editar contenido según su asignación; aprobar y publicar requiere permisos específicos.
- No se guardan credenciales de redes sociales en estas tablas.
- Cloudinary u otro proveedor conserva el binario; PostgreSQL conserva la referencia y metadatos.
- El flujo editorial y sus transiciones se especificarán antes de implementar.

### 3.5 Sitio institucional público

| Entidad | Tabla propuesta | Campos/relaciones principales |
|---|---|---|
| `SitePage` | `site_pages` | UUID, slug único, título, descripción SEO, estado de publicación, orden, autor, timestamps. |
| `SitePageSection` | `site_page_sections` | UUID, página, tipo de sección, título, contenido estructurado, orden, visibilidad y timestamps. |
| `SiteSetting` | `site_settings` | Clave única, valor estructurado, descripción, quién actualizó y timestamps. |

Relaciones:
- Una página contiene varias secciones ordenadas.
- Los recursos multimedia pueden vincularse a secciones mediante una relación explícita cuando se implemente el editor.
- La configuración institucional no debe mezclar secretos de infraestructura con contenido público.

Contenido institucional (historia, creencias, misión, ministerios, horarios y contacto) debe ser validado por responsables de la iglesia antes de publicarse. No se generará contenido doctrinal por defecto.

### 3.6 Formularios públicos y datos sensibles

| Entidad | Tabla propuesta | Campos/relaciones principales |
|---|---|---|
| `PublicFormSubmission` | `public_form_submissions` | UUID, tipo de formulario, datos de contacto mínimos, payload validado, estado, fecha de recepción, consentimiento cuando corresponda, metadatos antiabuso. |
| `PrayerRequest` | `prayer_requests` | UUID, texto del pedido, datos de contacto opcionales, consentimiento, estado, fecha de recepción y campos de acceso restringido. |

Reglas de privacidad:
- Los pedidos de oración y cualquier información de acompañamiento pastoral se almacenan separados de los formularios generales.
- Acceso limitado por permiso específico y necesidad operativa; no se hereda de `system_admin`.
- No se exponen en listados generales, dashboard, reportes ni búsquedas globales.
- Se definirá retención, anonimización y eliminación segura antes de habilitar recepción pública.
- No se recopilan datos personales que el formulario no necesite.

### 3.7 Notificaciones y auditoría transversal

| Entidad | Tabla propuesta | Campos/relaciones principales |
|---|---|---|
| `Notification` | `notifications` | UUID, tipo, título, mensaje, referencia interna opcional, creador/sistema, fecha de creación. |
| `NotificationRecipient` | `notification_recipients` | UUID, notificación, usuario destinatario, fecha de lectura, estado y timestamps. |
| `DomainAuditLog` | `domain_audit_logs` | UUID, actor, acción, dominio, identificador del recurso, resultado, fecha y metadatos seguros no sensibles. |

Reglas:
- Una notificación puede dirigirse a varios usuarios; cada destinatario tiene su propio estado de lectura.
- No se almacenan tokens de proveedores externos en notificaciones.
- La auditoría transversal complementará (no reemplazará automáticamente) la auditoría especializada de gestión de usuarios.
- No registrar contraseñas, tokens, cookies, pedidos de oración ni payloads sensibles completos en logs.

## 4. Mapa resumido de relaciones

```mermaid
erDiagram
  DEPARTMENTS ||--o{ ACTIVITIES : organiza
  USERS ||--o{ ACTIVITIES : crea
  USERS ||--o{ ACTIVITIES : responsable
  ACTIVITIES ||--o| CALENDAR_EVENTS : agenda
  CAMPAIGNS ||--o{ CAMPAIGN_DEPARTMENTS : incluye
  DEPARTMENTS ||--o{ CAMPAIGN_DEPARTMENTS : participa
  CAMPAIGNS ||--o{ CONTENTS : agrupa
  CONTENTS ||--o{ CONTENT_ASSETS : adjunta
  MEDIA_ASSETS ||--o{ CONTENT_ASSETS : reutiliza
  CONTENTS ||--o{ CONTENT_APPROVALS : revisa
  CONTENTS ||--o{ CONTENT_PUBLICATIONS : publica
  CALENDAR_EVENTS ||--o{ CALENDAR_EVENT_REMINDERS : recuerda
  USERS ||--o{ CALENDAR_EVENT_REMINDERS : recibe
  SITE_PAGES ||--o{ SITE_PAGE_SECTIONS : compone
  NOTIFICATIONS ||--o{ NOTIFICATION_RECIPIENTS : entrega
  USERS ||--o{ NOTIFICATION_RECIPIENTS : recibe
```

El diagrama es conceptual; no sustituye las FK, restricciones ni cardinalidades definitivas que se documentarán en cada módulo.

## 5. Orden previsto de implementación

1. **Actividades:** entidad, reglas de pertenencia departamental y API backend implementadas; pendiente integrar la interfaz administrativa.
2. **Calendario:** entidad y API backend implementadas en el avance actual; queda pendiente la interfaz administrativa y, en una etapa posterior, el proceso automático que dispare los recordatorios. Los eventos pueden reutilizar actividades y solicitudes sin confundir sus ciclos de vida.
3. **Campañas:** campañas y relación con departamentos.
4. **Contenidos:** contenidos, archivos, aprobaciones y publicaciones.
5. **Sitio público:** páginas, secciones y configuración pública.
6. **Formularios:** formularios generales y pedidos de oración aislados.
7. **Notificaciones y auditoría transversal:** destinatarios, lectura y trazabilidad.

Cada módulo tendrá DTOs, validaciones, servicio de dominio, repositorio de acceso a datos, permisos, pruebas unitarias y documentación de endpoints según corresponda.

## 6. Estrategia de creación de la base PostgreSQL

Objetivo: llegar a la primera inicialización de PostgreSQL con el esquema completo, evitando aplicar una migración incremental por cada módulo durante el desarrollo.

Plan acordado:
1. Completar y revisar todas las entidades y relaciones.
2. Verificar que las entidades registradas por TypeORM coincidan con el inventario.
3. Preparar un **baseline inicial consolidado** con tablas, índices, restricciones, claves foráneas y catálogos oficiales.
4. Probar la migración en una base PostgreSQL descartable/limpia y verificar el esquema resultante.
5. Conectar la base local definitiva y ejecutar el baseline una sola vez.
6. Mantener migraciones versionadas para cambios posteriores.

**Condición importante:** consolidar migraciones históricas es seguro únicamente antes de inicializar una base compartida o productiva. Si alguna base ya hubiera aplicado las migraciones actuales, no se deben borrar ni reescribir; se conserva el historial y se aplica una estrategia compatible.

Configuración que se mantiene:
- `synchronize: false`
- `migrationsRun: false`
- No ejecutar migraciones ni inicializar PostgreSQL hasta la aprobación y el momento acordado.
- No afirmar que existe una base real ni que fue probada mientras no se haya conectado y verificado.

## 7. Fuera de alcance por ahora

- Integraciones OAuth con redes sociales.
- Envío de correo, WhatsApp o push.
- Sincronización bidireccional con Google Calendar.
- Gestión de miembros/visitantes como CRM.
- Datos pastorales adicionales no definidos.
- Almacenamiento de archivos binarios en PostgreSQL.
- Estadísticas que no estén respaldadas por datos reales.

## 8. Criterio de aceptación del modelo completo

El modelo se considerará listo para la inicialización cuando:
- Toda entidad implementada esté incluida en este inventario.
- Cada relación tenga cardinalidad, FK y política de borrado explícitas.
- No existan duplicaciones entre actividad, solicitud, evento de calendario, campaña y contenido.
- Las entidades sensibles tengan permisos y retención definidos.
- Las restricciones, índices y valores únicos estén documentados.
- Las migraciones generen el esquema completo en una base limpia.
- Las pruebas de integración con PostgreSQL confirmen creación, relaciones y restricciones.
