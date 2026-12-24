---
"@devlusoft/devix": major
---

Cada `page.tsx` dentro de `app/` publica su URL, con los `layout.tsx` de sus carpetas. Las páginas llegan dibujadas desde el servidor, se hidratan completas y navegan sin recargar.

Para actualizar tu proyecto:

- Instala `@solidjs/router` 2.0.1.
- Mueve el contenido de `app/app.tsx` a `app/page.tsx`: `app/app.tsx` ya no se usa.
- Agrega `<HydrationScript />`, de `@solidjs/web`, al `<head>` de `app/document.tsx`.
- Quita `<Wake>` y deja su contenido: `Wake` ya no existe, porque toda la página se hidrata. `@devlusoft/devix` ya no se importa directamente, solo `@devlusoft/devix/config` y `@devlusoft/devix/vite`.
