import { createSignal } from 'solid-js'

interface CounterProps {
  label: string
  start: number
}

export function Counter(props: CounterProps) {
  const [count, setCount] = createSignal(props.start)

  return (
    <button onClick={() => setCount((n) => n + 1)}>{`${props.label}: ${count()}`}</button>
  )
}
