# Arquitectura técnica

## Organización del repositorio

Monorepositorio con dos aplicaciones independientes y npm como único gestor de paquetes. Cada aplicación tiene dependencias y lockfile propios.

- `frontend/`: Next.js App Router, React, TypeScript y Tailwind CSS.
- `backend/`: NestJS, PostgreSQL, TypeORM y Swagger.
- `docs/`: documentación técnica y decisiones.

No se incorpora Turbo, Nx ni otro orquestador hasta que el flujo de trabajo lo justifique.

## Versiones base

Versiones estables elegidas para el inicio del proyecto (diciembre de 2026):

- Node.js 24.22.3, definida en `.nvmrc` (NestJS 12 Schematics requiere Node.js 24.15 o superior).
- Next.js 16.5.1 y React 19.3.1.
- Tailwind CSS 4.3.5.
- NestJS 12.6.3.
- TypeORM 0.3.31 y PostgreSQL mediante `pg`.

Se prioriza compatibilidad y estabilidad de las herramientas del ecosistema antes que adoptar una versión mayor recién publicada de un paquete auxiliar. Las versiones exactas quedan registradas en los manifiestos y lockfiles.

## Backend

Los módulos se organizan por dominio. Cuando corresponda, cada módulo contendrá:

- Controllers: HTTP, validación de transporte y delegación.
- Services: reglas y casos de uso.
- Repositories: consultas y persistencia.
- DTOs: contratos de entrada y salida.
- Entities: modelo persistente.

No se realizan consultas TypeORM desde controllers o services. No se colocan reglas de negocio en repositories ni se exponen entidades persistentes directamente como respuestas.

La API utiliza el prefijo `/api/v1`, validación global con `ValidationPipe`, configuración de entorno validada, Helmet, CORS explícito y documentación OpenAPI. Las migraciones son el mecanismo de evolución del esquema. `synchronize` permanece desactivado.

## Frontend

Las rutas viven en App Router. La estructura se separará por grupos públicos y administrativos cuando se implementen esas pantallas. Las funcionalidades se organizan en `features/`; los componentes compartidos, en `components/`; y el acceso HTTP, en `lib/`.

Las páginas componen pantallas. La lógica reutilizable pertenece a hooks, servicios o módulos de dominio, no a componentes de página gigantes.

## Seguridad y privacidad

- Secretos únicamente en variables de entorno; nunca en el repositorio.
- Validación de entradas en la API.
- Autenticación, sesiones y autorización centralizadas antes de habilitar el panel.
- Cookies `httpOnly`, `secure` en producción y política `sameSite` adecuada cuando se implemente sesión web.
- Acceso mínimo necesario a datos sensibles.
- Los pedidos de oración y datos de acompañamiento requieren permisos, retención y controles específicos.
- No se publicará contenido institucional sin aprobación.

## Estado / decisiones pendientes

- Modelo de usuarios, roles y permisos.
- Estrategia de sesiones y protección CSRF.
- Primeras entidades de dominio y migraciones.
- Proveedor de PostgreSQL, backups y recuperación.
- Política de retención de datos sensibles.
- Contratos definitivos de formularios y módulos.
- Despliegue, dominios y almacenamiento de medios.

No se debe construir funcionalidad operativa antes de revisar el requerimiento, el modelo y sus permisos.
