import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { CircleAlert } from "lucide-react"
import { GestionExposiciones } from "@/components/admin/exposiciones/gestion-exposiciones"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { Skeleton } from "@/components/ui/skeleton"
import {
  consultarExposicionesGestion,
  type ExposicionDTO,
} from "@/modules/catalogo"
import {
  actualizarExposicionAction,
  eliminarExposicionAction,
  registrarExposicionAction,
} from "./actions"

export const metadata: Metadata = {
  title: "Exposiciones",
}

function EsqueletoExposiciones() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-8 w-full sm:max-w-sm" />
        <Skeleton className="h-8 w-40" />
      </div>
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  )
}

function ErrorCargaExposiciones() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No pudimos cargar las exposiciones
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar las exposiciones del museo. Recarga la
        página o inténtalo de nuevo en unos minutos.
      </p>
    </div>
  )
}

async function ContenidoExposiciones() {
  await io()

  let exposiciones: ExposicionDTO[]
  try {
    exposiciones = await consultarExposicionesGestion()
  } catch (error) {
    console.error("No se pudieron consultar las exposiciones", error)
    return <ErrorCargaExposiciones />
  }

  return (
    <GestionExposiciones
      exposicionesIniciales={exposiciones}
      accionRegistrar={registrarExposicionAction}
      accionActualizar={actualizarExposicionAction}
      accionEliminar={eliminarExposicionAction}
    />
  )
}

export default function ExposicionesPage() {
  return (
    <RequerirRol roles={["curator"]}>
      <section
        aria-labelledby="exposiciones-title"
        className="flex max-w-5xl flex-col gap-6"
      >
        <header className="flex flex-col gap-2">
          <h1
            id="exposiciones-title"
            className="font-heading text-3xl font-semibold"
          >
            Exposiciones
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Registra, consulta, busca, actualiza y cancela las exposiciones
            permanentes y temporales del museo. Las exposiciones con boletos o
            convenios de préstamo asociados no se pueden cancelar.
          </p>
        </header>
        <Suspense fallback={<EsqueletoExposiciones />}>
          <ContenidoExposiciones />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
