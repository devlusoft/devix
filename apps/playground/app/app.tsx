import { Wake } from '@devlusoft/devix'
import { GreetButton } from './components/greet-button'

export default function App() {
  return (
    <>
      <h1>Hola devix</h1>
      <Wake when="load"><GreetButton/></Wake>
    </>
  )
}