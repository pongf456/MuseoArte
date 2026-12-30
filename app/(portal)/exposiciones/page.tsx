import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { EsqueletoCatalogoExposiciones } from "@/components/portal/esqueleto-catalogo-exposiciones"
import { EstadoErrorCatalogo } from "@/components/portal/estado-catalogo-exposiciones"
import { FiltrosCatalogoExposiciones } from "@/components/portal/filtros-catalogo-exposiciones"
import { ListaCatalogoExposiciones } from "@/components/portal/lista-catalogo-exposiciones"
import {
  normalizarFiltrosExposiciones,
  obtenerCatalogoExposiciones,
  type ExposicionCatalogo,
} from "@/modules/catalogo"

export const metadata: Metadata = {
  title: "Exposiciones",
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

async function CatalogoExposiciones({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const params = await searchParams
  const filtros = normalizarFiltrosExposiciones({
    tipo: params.tipo,
    busqueda: params.q,
  })
  const hayFiltros =
    filtros.tipo !== undefined || filtros.busqueda !== undefined

  let exposiciones: ExposicionCatalogo[]
  try {
    await io()
    exposiciones = await obtenerCatalogoExposiciones(filtros)
  } catch (error) {
    console.error("No se pudo consultar el catálogo de exposiciones", error)
    return <EstadoErrorCatalogo />
  }

  return (
    <>
      <FiltrosCatalogoExposiciones
        busqueda={filtros.busqueda}
        tipo={filtros.tipo}
      />
      <ListaCatalogoExposiciones
        exposiciones={exposiciones}
        hayFiltros={hayFiltros}
      />
    </>
  )
}

export default function ExposicionesPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  return (
    <section
      aria-labelledby="catalogo-exposiciones"
      className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col gap-2">
        <h1
          id="catalogo-exposiciones"
          className="font-heading text-4xl font-semibold sm:text-5xl"
        >
          Exposiciones
        </h1>
        <p className="max-w-2xl text-base leading-7 text-muted-foreground">
          Descubre las exposiciones permanentes y temporales del museo. Busca
          por título o filtra según el tipo de exposición.
        </p>
      </div>
      <Suspense fallback={<EsqueletoCatalogoExposiciones />}>
        <CatalogoExposiciones searchParams={searchParams} />
      </Suspense>
    </section>
  )
}
