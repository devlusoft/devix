import { useParams } from '@solidjs/router'

export default function ProductPage() {
  const params = useParams<{ id: string }>()
  return <h1>{`Producto ${params.id}`}</h1>
}
