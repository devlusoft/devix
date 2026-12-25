import { env } from 'virtual:solid-env/client'

export default function ContactPage() {
  return <h1>{`Contacto de ${env.PUBLIC_APP_NAME}`}</h1>
}
