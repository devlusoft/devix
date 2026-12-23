# devix

Framework sobre Solid 2 y Vite. La app se renderiza en el servidor, y en el navegador solo se hidratan los componentes envueltos en `<Wake>`.

## Instalación

```bash
npm install @devlusoft/devix solid-js @solidjs/web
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

devix busca la app en dos archivos:

```
app/
├── app.tsx         # componente raiz
├── document.tsx    # shell del documento - html, head, body
```

`app/app.tsx` exporta el componente raíz:

```typescript jsx
export default function App() {
  return (
    <h1>Hola devix</h1>
  )
}
```

`app/document.tsx` recibe la app como props.children y renderiza el documento completo:

```typescript jsx
import type { ParentProps } from 'solid-js'

export default function Document(props: ParentProps) {
  return (
    <html lang="es">
    <head>
      <meta charset="utf-8"/>
      <meta name="viewport" content="width=device-width, initial-scale=1"/>
      <title>devix playground</title>
    </head>
    <body>{props.children}</body>
    </html>
  )
}
```

## Requisitos

- Node >= 22.18
- Solid 2 (`solid-js`, `@solidjs/web`)
- Vite 8

## Estado

devix está en alpha. Esta versión solo aporta el arranque.
