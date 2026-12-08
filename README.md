# Plataforma digital institucional

Proyecto independiente para desarrollar la plataforma digital de la Iglesia Adventista en Tucumán.

La solución contempla dos componentes principales:

- **Web pública:** información institucional aprobada, ministerios, actividades y recursos.
- **Panel administrativo:** herramientas privadas para gestionar solicitudes, actividades y producción de comunicaciones.

## Estructura del repositorio

```text
frontend/   Aplicación web (Next.js, React, TypeScript y Tailwind CSS)
backend/    API (NestJS, TypeScript, PostgreSQL y TypeORM)
docs/       Decisiones y documentación técnica
```

## Estado

Proyecto en etapa de preparación técnica. No se debe publicar contenido institucional, doctrinal, datos de contacto, nombres, horarios, ubicaciones ni imágenes sin revisión y aprobación expresa.

## Desarrollo

La configuración ejecutable de frontend y backend se incorporará en sus respectivas etapas, acompañada de instrucciones reproducibles y pruebas.

Consultar [docs/architecture.md](docs/architecture.md) para conocer los criterios arquitectónicos iniciales.

## Flujo Git

- `main`: rama estable.
- `develop`: integración de trabajo.
- `feature/*`: funcionalidades.
- `fix/*`: correcciones.
- `chore/*`: mantenimiento y configuración.

Los cambios se realizan en ramas de trabajo y se integran a `main` únicamente mediante revisión y aprobación.
