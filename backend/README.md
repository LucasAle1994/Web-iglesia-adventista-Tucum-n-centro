# Backend

API institucional desarrollada con NestJS, TypeScript y PostgreSQL mediante TypeORM.

La aplicación todavía no está inicializada. La configuración se realizará en el siguiente bloque técnico, incluyendo versiones compatibles, validación global, configuración por entorno y documentación Swagger.

Criterios:
- Controllers limitados a HTTP y delegación.
- Services con lógica de negocio.
- Repositories dedicados exclusivamente al acceso a datos.
- DTOs para validar entradas y definir contratos.
- Entities para persistencia; no exponerlas directamente como respuestas.
- Módulos organizados por dominio.
