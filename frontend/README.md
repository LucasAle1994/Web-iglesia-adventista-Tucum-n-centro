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

## Acceso administrativo

- Ruta de ingreso: `/ingresar`.
- Gestión de cuentas y roles: `/admin/usuarios`.
- La sesión utiliza cookies `httpOnly`; el navegador no lee ni almacena tokens.
- El cliente HTTP envía credenciales y solicita la rotación de sesión cuando la API devuelve `401`.
- La API debe permitir el origen exacto del frontend en `CORS_ORIGIN` (por defecto, `http://localhost:3001` en desarrollo).
- Configurar `NEXT_PUBLIC_API_URL` en `.env.local`; por defecto apunta a `http://localhost:3000/api/v1`.

La interfaz consume los endpoints de autenticación y administración implementados en NestJS. Las operaciones siguen sujetas a los permisos del backend; ocultar o mostrar controles en la interfaz no constituye una autorización.
