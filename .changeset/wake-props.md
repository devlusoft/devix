---
"@devlusoft/devix": minor
---

`Wake` ahora pasa al componente despertado las props que recibe en el servidor, y varios `Wake` conviven en la misma
página: cada uno se hidrata por separado y, si uno falla, los demás siguen funcionando.
