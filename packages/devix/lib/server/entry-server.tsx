import { NoHydration } from 'solid-js'
import { getRequestEvent, renderToStream } from '@solidjs/web'
import manifest from 'virtual:solid-manifest'
import Document from 'virtual:devix/document'
import App from 'virtual:devix/app'
import { WakeBootContext, createWakeBoot } from 'virtual:devix/wake-boot'

export function render(request: Request, context: { clientEntry: string }) {
  const boot = createWakeBoot(context.clientEntry, manifest)

  return renderToStream(
    () => (
      <NoHydration>
        <WakeBootContext value={boot}>
          <Document>
            <App />
          </Document>
        </WakeBootContext>
      </NoHydration>
    ),
    { manifest, nonce: getRequestEvent()?.nonce ?? undefined },
  )
}
