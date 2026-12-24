import { ProductTable } from './product-table'

export default function ProductsPage() {
  return (
    <>
      <h1>Productos</h1>
      <ProductTable />
      <a href="/products/new">Nuevo producto</a> <a href="/products/7">Ver producto 7</a>
    </>
  )
}
