# Contribuir

devlusoft mantiene devix. Si encuentras un bug, abre un issue.

Toda contribución entra por PR y se abre contra `next`.

## Correr el playground

`pnpm dev` y el build del playground necesitan sus variables de entorno. Copia los valores de ejemplo la primera vez:

```bash
cp apps/playground/.env.example apps/playground/.env.local
pnpm build
pnpm dev
```

Las pruebas no usan `.env.local`: definen sus propios valores.

## Para cerrar un PR

- [ ] CI en verde
- [ ] Cada criterio de su issue está comprobado, con el comando o la evidencia que lo demuestra.
- [ ] Hay un changeset si el PR cambia un paquete publicado. El formato está en [`.changeset/README.md`](.changeset/README.md)
- [ ] La PR cierra su issue, con `Closes #N` en el cuerpo.

## Antes de abrir un PR

```bash
pnpm fmt            # da formato; CI lo revisa con pnpm fmt:check
pnpm build
pnpm typegen        # genera los tipos de las rutas; lint y typecheck los usan
pnpm lint
pnpm typecheck
pnpm test
pnpm test:browser
pnpm test:package   # instala el paquete en un proyecto temporal
```

La primera vez, instala el navegador de las pruebas con `pnpm --filter playground exec playwright install chromium`.
