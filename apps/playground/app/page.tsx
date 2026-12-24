import { Counter } from './components/counter'

export default function HomePage() {
  return (
    <>
      <h1>Hola devix</h1>
      <Counter label="Manzanas" start={0} />
    </>
  )
}
