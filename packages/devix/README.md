# devix

Framework sobre Solid 2 y Vite. Cada página llega dibujada desde el servidor, se hidrata completa en el navegador y navega sin recargar.

## Instalación

```bash
npm install @devlusoft/devix solid-js @solidjs/web @solidjs/router
npm install -D vite
```

devix va en `dependencies` porque `devix start` lo usa en producción.

## Uso

Agrega los comandos a tu `package.json`:

```json
{
  "type": "module",
  "scripts": {
    "dev": "devix dev",
    "build": "devix build",
    "start": "devix start"
  }
}
```

| Comando       | Qué hace                                           |
| ------------- | -------------------------------------------------- |
| `devix dev`   | Levanta el servidor de desarrollo y muestra su URL |
| `devix build` | Genera `dist/client` y `dist/server`               |
| `devix start` | Sirve ese build con Node, sin Vite                 |

`devix build` no revisa tipos. Hazlo con `tsc --noEmit` en un script aparte.

Agrega `dist` y `.devix` a tu `.gitignore`: devix genera las dos carpetas.

## Configuración

`devix.config.ts` es opcional:

```ts
import { defineConfig } from '@devlusoft/devix/config'

export default defineConfig({
  devServer: { port: 4000 },
  vite: {},
})
```

- `devServer.port` es el puerto de `devix dev`. Sin configurarlo vale 3000. Si está ocupado, usa el siguiente libre.
- `vite` acepta opciones de Vite, incluidos plugins. No admite `root`, `configFile`, `build.outDir`, `server.port` ni `server.host`, porque devix los controla.

Node carga este archivo directamente: sus imports relativos llevan extensión (`./plugin.ts`) y no admite `enum` ni los alias de `tsconfig.json`. `devix dev` lo lee al arrancar: reinícialo después de cambiarlo.

`devix start` no lee `devix.config.ts`. El puerto y la dirección salen del entorno:

| Variable | `devix dev`                     | `devix start`                 |
| -------- | ------------------------------- | ----------------------------- |
| `PORT`   | Gana sobre `devServer.port`     | Sin definirla, vale 3000      |
| `HOST`   | Sin definirla, vale `localhost` | Sin definirla, vale `0.0.0.0` |

Al recibir `SIGTERM`, `devix start` termina las peticiones en curso y sale. Si pasan 10 segundos, sale con código 1.

## Convenciones

Cada `page.tsx` dentro de `app/` publica una URL:

```
app/
├── document.tsx             # html, head y body
├── layout.tsx               # envuelve todas las páginas
├── page.tsx                 # /
├── (site)/
│   └── about/
│       └── page.tsx         # /about
└── products/
    ├── layout.tsx           # envuelve /products y /products/new
    ├── page.tsx             # /products
    ├── product-table.tsx    # sin URL
    └── new/
        └── page.tsx         # /products/new
```

- Solo `page.tsx` publica una URL. Los demás archivos pueden vivir junto a ella sin exponerse.
- Una carpeta entre paréntesis agrupa páginas y no aparece en la URL.
- `/products/` responde la misma página que `/products`.
- Una URL sin página responde 404.

### Páginas

`page.tsx` exporta su componente por defecto:

```tsx
export default function ProductsPage() {
  return <h1>Productos</h1>
}
```

Enlaza con un `<a>` normal: navega sin recargar y conserva el estado de los layouts que comparten las dos páginas. Las demás funciones de navegación se importan de `@solidjs/router`.

En un enlace a un archivo que se descarga agrega `download`, o `rel="external"` si lleva a algo que no es una página de `app/`. Así el navegador lo abre directamente.

### Layouts

`layout.tsx` es opcional. Envuelve las páginas de su carpeta y de sus subcarpetas, de afuera hacia adentro, y las recibe en `props.children`:

```tsx
import type { ParentProps } from 'solid-js'

export default function ProductsLayout(props: ParentProps) {
  return <main>{props.children}</main>
}
```

### Documento

`app/document.tsx` es obligatorio y dibuja el documento completo:

```tsx
import type { ParentProps } from 'solid-js'
import { HydrationScript } from '@solidjs/web'

export default function Document(props: ParentProps) {
  return (
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Mi proyecto</title>
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  )
}
```

`<HydrationScript />` va dentro de `<head>`. Sin él, la página se ve pero no responde a los clics.

### Errores

`devix dev` y `devix build` fallan con el nombre del archivo cuando:

- `page.tsx`, `layout.tsx` o `document.tsx` no exporta su componente por defecto.
- `page.tsx` o `layout.tsx` exporta `route` o `metadata`: son nombres reservados que todavía no están disponibles.
- Dos páginas publican la misma URL.
- Una carpeta lleva corchetes, como `[id]`.

## Requisitos

- Node >= 22.18
- Solid 2 (`solid-js`, `@solidjs/web`)
- `@solidjs/router` 2
- Vite 8

## Estado

devix está en alpha. Todavía no hay parámetros en la URL, páginas de error propias ni pantallas de carga.
