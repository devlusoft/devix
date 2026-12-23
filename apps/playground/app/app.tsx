import { Wake } from '@devlusoft/devix'
import { GreetButton } from './components/greet-button'
import { Counter } from './components/counter'

export default function App() {
  return (
    <>
      <h1>Hola devix</h1>
      <Wake when="load">
        <GreetButton />
      </Wake>
      <Wake when="load">
        <Counter label="Manzanas" start={3} />
      </Wake>
      <Wake when="load">
        <Counter label="Peras" start={10} />
      </Wake>
    </>
  )
}
