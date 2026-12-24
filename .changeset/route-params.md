---
"@devlusoft/devix": minor
---

Las carpetas `[name]` y `[...name]` dentro de `app/` publican URL con parámetros. `@devlusoft/devix/routes` exporta `paths`, que arma las URL del proyecto con tipos, y `PageParams`, con los parámetros de cada página. `devix typegen` genera esos tipos sin compilar.

Para usar los tipos, agrega `".devix/*.d.ts"` al `include` de tu `tsconfig.json`.
