import { paths } from '@devlusoft/devix/routes'
import { ProductTable } from './product-table'

export default function ProductsPage() {
  return (
    <>
      <h1>Productos</h1>
      <ProductTable />
      <a href={paths.products.new}>Nuevo producto</a>{' '}
      <a href={paths.products('7')}>Ver producto 7</a>{' '}
      <a href={paths.products('a b')}>Ver producto a b</a>
    </>
  )
}
