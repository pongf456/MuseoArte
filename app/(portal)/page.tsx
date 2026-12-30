import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { AccesosPrincipales } from "@/components/portal/accesos-principales"
import { EsqueletoExposiciones } from "@/components/portal/esqueleto-exposiciones"
import { EstadoErrorExposiciones } from "@/components/portal/estado-exposiciones"
import { HeroMuseo } from "@/components/portal/hero-museo"
import { InfoMuseo } from "@/components/portal/info-museo"
import { ListaExposicionesDestacadas } from "@/components/portal/lista-exposiciones-destacadas"
import {
  obtenerExposicionesDestacadas,
  type ExposicionCatalogo,
} from "@/modules/catalogo"

export const metadata: Metadata = {
  title: "Inicio",
}

async function ExposicionesDestacadas() {
  await io()

  let exposiciones: ExposicionCatalogo[]
  try {
    exposiciones = await obtenerExposicionesDestacadas()
  } catch (error) {
    console.error("No se pudieron consultar las exposiciones destacadas", error)
    return <EstadoErrorExposiciones />
  }

  return <ListaExposicionesDestacadas exposiciones={exposiciones} />
}

export default function HomePage() {
  return (
    <>
      <HeroMuseo />

      <section
        aria-labelledby="exposiciones-destacadas"
        className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-12 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col gap-2">
          <h2
            id="exposiciones-destacadas"
            className="font-heading text-3xl font-semibold sm:text-4xl"
          >
            Exposiciones destacadas
          </h2>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground">
            Exposiciones temporales vigentes y próximas que puedes visitar en el
            museo.
          </p>
        </div>
        <Suspense fallback={<EsqueletoExposiciones />}>
          <ExposicionesDestacadas />
        </Suspense>
      </section>

      <AccesosPrincipales />
      <InfoMuseo />
    </>
  )
}
