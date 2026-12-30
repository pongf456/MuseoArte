import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { CircleAlert } from "lucide-react"
import { GestionConvenios } from "@/components/admin/convenios/gestion-convenios"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { Skeleton } from "@/components/ui/skeleton"
import {
  consultarExposicionesGestion,
  type ExposicionDTO,
} from "@/modules/catalogo"
import {
  consultarConvenios,
  consultarMuseosExternos,
  hayFiltrosConvenios,
  normalizarFiltrosConvenios,
  type ConvenioListadoDTO,
  type MuseoExternoDTO,
} from "@/modules/convenios"
import { consultarObras, type ObraResumenDTO } from "@/modules/inventario"
import { solicitarPrestamoAction } from "./actions"

export const metadata: Metadata = {
  title: "Convenios",
}

function EsqueletoConvenios() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-32" />
      </div>
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  )
}

function ErrorCargaConvenios() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No pudimos cargar los convenios de préstamo
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar los convenios de préstamo del museo.
        Recarga la página o inténtalo de nuevo en unos minutos.
      </p>
    </div>
  )
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

async function ContenidoConvenios({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  await io()

  const params = await searchParams
  const filtrosCrudos = {
    estado: params.estado,
    museo: params.museo,
    exposicion: params.exposicion,
    q: params.q,
  }
  const filtros = normalizarFiltrosConvenios(filtrosCrudos)
  const hayFiltros = hayFiltrosConvenios(filtros)

  let convenios: ConvenioListadoDTO[]
  let museosExternos: MuseoExternoDTO[]
  let exposiciones: ExposicionDTO[]
  let obras: ObraResumenDTO[]
  try {
    const datos = await Promise.all([
      consultarConvenios(filtrosCrudos),
      consultarMuseosExternos(),
      consultarExposicionesGestion(),
      consultarObras(),
    ])
    convenios = datos[0]
    museosExternos = datos[1]
    exposiciones = datos[2]
    obras = datos[3]
  } catch (error) {
    console.error("No se pudieron consultar los convenios de préstamo", error)
    return <ErrorCargaConvenios />
  }

  return (
    <GestionConvenios
      key={`${filtros.estado ?? ""}|${filtros.externalMuseumId ?? ""}|${filtros.exhibitionId ?? ""}|${filtros.busqueda ?? ""}`}
      conveniosIniciales={convenios}
      museosExternos={museosExternos}
      exposicionesTemporales={exposiciones.filter(
        (exposicion) => exposicion.type === "temporary",
      )}
      obras={obras}
      accionSolicitar={solicitarPrestamoAction}
      filtros={filtros}
      hayFiltros={hayFiltros}
    />
  )
}

export default function ConveniosPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  return (
    <RequerirRol roles={["curator"]}>
      <section
        aria-labelledby="convenios-title"
        className="flex max-w-6xl flex-col gap-6"
      >
        <header className="flex flex-col gap-2">
          <h1
            id="convenios-title"
            className="font-heading text-3xl font-semibold"
          >
            Convenios
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Solicita obras prestadas de museos externos para exposiciones
            temporales del museo y consulta el estado de cada convenio de
            préstamo.
          </p>
        </header>
        <Suspense fallback={<EsqueletoConvenios />}>
          <ContenidoConvenios searchParams={searchParams} />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
