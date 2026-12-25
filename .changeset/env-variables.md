---
"@devlusoft/devix": minor
---

Un `env.ts` opcional declara y valida las variables de entorno del proyecto. Las de `client` empiezan con `PUBLIC_` y se validan en `devix build`; las de `server` se validan al arrancar `devix start` y nunca llegan al navegador. Las dos se leen con tipos desde `virtual:solid-env/client` y `virtual:solid-env/server`.

`devix dev`, `devix build` y `devix start` leen `.env.local`. Vite ya no lee otros archivos `.env`, las variables `VITE_` dejan de exponerse al navegador y `vite` ya no admite `envDir` ni `envPrefix`.
