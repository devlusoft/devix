import { useParams } from '@solidjs/router'

export default function DocsPage() {
  const params = useParams<{ path: string }>()
  return (
    <>
      <h1>{params.path === '' ? 'Documentos' : `Documento ${params.path}`}</h1>
      <a href="/docs/a/b/c">Documento de ejemplo</a>
    </>
  )
}
