import { type PageParams, paths } from '@devlusoft/devix/routes'
import { useParams } from '@solidjs/router'

export default function DocsPage() {
  const params = useParams<PageParams['/docs/[...path]']>()
  return (
    <>
      <h1>{params.path === '' ? 'Documentos' : `Documento ${params.path}`}</h1>
      <a href={paths.docs('a/b/c')}>Documento de ejemplo</a>
    </>
  )
}
