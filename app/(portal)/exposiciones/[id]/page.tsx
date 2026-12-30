import type { Metadata } from "next"
import { Suspense } from "react"
import { ContenidoDetalleExposicion } from "@/components/portal/contenido-detalle-exposicion"
import { EsqueletoDetalleExposicion } from "@/components/portal/esqueleto-detalle-exposicion"

export const metadata: Metadata = {
  title: "Exposición",
}

type Params = Promise<{ id: string }>

export default function DetalleExposicionPage({
  params,
}: {
  params: Params
}) {
  return (
    <section
      aria-label="Detalle de exposición"
      className="mx-auto flex w-full max-w-6xl flex-col px-4 py-12 sm:px-6 lg:px-8"
    >
      <Suspense fallback={<EsqueletoDetalleExposicion />}>
        <ContenidoDetalleExposicion params={params} />
      </Suspense>
    </section>
  )
}
