# Frontend

Aplicación web pública y panel administrativo con Next.js App Router, React, TypeScript y Tailwind CSS.

## Comandos

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm run build
npm start
```

La aplicación usa el puerto 3000 por defecto; para trabajar junto a la API NestJS, iniciar con `npm run dev -- --port 3001`.

## Variables de entorno

Copiar `.env.example` a `.env.local`. La URL pública de la API se configura mediante `NEXT_PUBLIC_API_URL`.

## Organización

- `src/app/`: rutas y layouts.
- `src/features/`: funcionalidades de negocio.
- `src/components/`: componentes compartidos.
- `src/lib/`: utilidades y cliente HTTP.

La portada es una pantalla técnica temporal. No incluye contenido institucional pendiente de aprobación.
