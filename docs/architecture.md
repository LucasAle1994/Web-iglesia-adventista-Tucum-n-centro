# Arquitectura inicial

## 1. Organización

Se adopta un monorepositorio con dos aplicaciones independientes:

- `frontend/`: Next.js para el sitio público y el panel privado.
- `backend/`: NestJS como API HTTP.
- `docs/`: decisiones y documentación técnica.

Cada aplicación mantiene sus propias dependencias, scripts y configuración. No se incorpora un gestor de monorepo adicional en esta etapa para evitar complejidad sin una necesidad demostrada.

## 2. Backend

Los módulos se organizarán por dominio. Cuando corresponda, cada módulo contendrá:

- Controllers: recepción HTTP, validación de transporte y delegación.
- Services: reglas y casos de uso.
- Repositories: consultas y persistencia.
- DTOs: contratos de entrada y salida.
- Entities: modelo persistente.

Los services no ejecutarán consultas TypeORM directamente. Los repositories no contendrán reglas de negocio.

## 3. Frontend

Las rutas se separarán en grupos públicos y administrativos. Las funcionalidades vivirán en módulos dentro de `features/`; las páginas compondrán pantallas y delegarán la lógica reutilizable a componentes, hooks y servicios.

## 4. Persistencia

PostgreSQL será la base relacional. TypeORM se utilizará desde el backend. La estrategia de migraciones, restricciones, índices y relaciones se definirá junto con cada modelo; no se habilitará sincronización automática de esquema en producción.

## 5. Seguridad

- Configuración sensible mediante variables de entorno.
- Validación de entradas en el backend.
- Autenticación y autorización centralizadas.
- Cookies httpOnly cuando se implemente la sesión web.
- Acceso mínimo necesario a información sensible.
- Los datos de oración y acompañamiento requerirán controles específicos antes de habilitar formularios públicos.

## 6. Contenido institucional

No se incorporará información doctrinal, histórica, nombres, ubicaciones, horarios, fotografías ni datos de contacto sin confirmación del responsable institucional y, cuando corresponda, revisión pastoral.

## 7. Despliegue e infraestructura

La infraestructura de API y PostgreSQL queda pendiente de una evaluación de costo, seguridad, backups y mantenimiento. El frontend podrá desplegarse en Vercel una vez definidos los entornos y dominios.

## 8. Decisiones pendientes

- Versiones concretas de Node.js, Next.js y NestJS.
- Estrategia de autenticación y sesiones.
- Proveedor de PostgreSQL y backend.
- Política de backups y recuperación.
- Contratos de API y estrategia de versionado.
- Política de retención y acceso a datos sensibles.
