import type { PageParams } from '@devlusoft/devix/routes'
import { useParams } from '@solidjs/router'

export default function ProductPage() {
  const params = useParams<PageParams['/products/[id]']>()
  return <h1>{`Producto ${params.id}`}</h1>
}
