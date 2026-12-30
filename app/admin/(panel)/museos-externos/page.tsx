import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { CircleAlert } from "lucide-react"
import { GestionMuseosExternos } from "@/components/admin/museos-externos/gestion-museos-externos"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { Skeleton } from "@/components/ui/skeleton"
import {
  consultarMuseosExternos,
  type MuseoExternoDTO,
} from "@/modules/convenios"
import {
  actualizarMuseoExternoAction,
  eliminarMuseoExternoAction,
  registrarMuseoExternoAction,
} from "./actions"

export const metadata: Metadata = {
  title: "Museos externos",
}

function EsqueletoMuseosExternos() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-8 w-full sm:max-w-sm" />
        <Skeleton className="h-8 w-24" />
      </div>
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  )
}

function ErrorCargaMuseosExternos() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No pudimos cargar los museos externos
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar los museos externos del museo. Recarga
        la página o inténtalo de nuevo en unos minutos.
      </p>
    </div>
  )
}

async function ContenidoMuseosExternos() {
  await io()

  let museos: MuseoExternoDTO[]
  try {
    museos = await consultarMuseosExternos()
  } catch (error) {
    console.error("No se pudieron consultar los museos externos", error)
    return <ErrorCargaMuseosExternos />
  }

  return (
    <GestionMuseosExternos
      museosIniciales={museos}
      accionRegistrar={registrarMuseoExternoAction}
      accionActualizar={actualizarMuseoExternoAction}
      accionEliminar={eliminarMuseoExternoAction}
    />
  )
}

export default function MuseosExternosPage() {
  return (
    <RequerirRol roles={["curator"]}>
      <section
        aria-labelledby="museos-externos-title"
        className="flex max-w-5xl flex-col gap-6"
      >
        <header className="flex flex-col gap-2">
          <h1
            id="museos-externos-title"
            className="font-heading text-3xl font-semibold"
          >
            Museos externos
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Registra, consulta, busca y actualiza los museos externos que
            colaboran con el museo. Los museos referenciados por obras o
            convenios de préstamo no se pueden eliminar.
          </p>
        </header>
        <Suspense fallback={<EsqueletoMuseosExternos />}>
          <ContenidoMuseosExternos />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
