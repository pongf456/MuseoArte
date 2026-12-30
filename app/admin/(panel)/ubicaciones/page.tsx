import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { CircleAlert } from "lucide-react"
import { GestionUbicaciones } from "@/components/admin/ubicaciones/gestion-ubicaciones"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { Skeleton } from "@/components/ui/skeleton"
import { obtenerSesionActual } from "@/modules/identidad"
import { consultarUbicaciones, type UbicacionDTO } from "@/modules/inventario"
import {
  actualizarUbicacionAction,
  eliminarUbicacionAction,
  registrarUbicacionAction,
} from "./actions"

export const metadata: Metadata = {
  title: "Ubicaciones",
}

function EsqueletoUbicaciones() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-8 w-full sm:max-w-sm" />
        <Skeleton className="h-8 w-32" />
      </div>
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  )
}

function ErrorCargaUbicaciones() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No pudimos cargar las ubicaciones
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar las ubicaciones del museo. Recarga la
        página o inténtalo de nuevo en unos minutos.
      </p>
    </div>
  )
}

async function ContenidoUbicaciones() {
  await io()

  const sesion = await obtenerSesionActual()
  const puedeGestionar = sesion?.roles.includes("curator") ?? false

  let ubicaciones: UbicacionDTO[]
  try {
    ubicaciones = await consultarUbicaciones()
  } catch (error) {
    console.error("No se pudieron consultar las ubicaciones", error)
    return <ErrorCargaUbicaciones />
  }

  return (
    <GestionUbicaciones
      ubicacionesIniciales={ubicaciones}
      soloLectura={!puedeGestionar}
      accionRegistrar={registrarUbicacionAction}
      accionActualizar={actualizarUbicacionAction}
      accionEliminar={eliminarUbicacionAction}
    />
  )
}

export default function UbicacionesPage() {
  return (
    <RequerirRol roles={["curator", "inventory_manager"]}>
      <section
        aria-labelledby="ubicaciones-title"
        className="flex max-w-5xl flex-col gap-6"
      >
        <header className="flex flex-col gap-2">
          <h1
            id="ubicaciones-title"
            className="font-heading text-3xl font-semibold"
          >
            Ubicaciones
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Consulta las salas de exhibición y bóvedas del museo. Un curador
            puede registrarlas, actualizarlas o eliminarlas cuando ninguna obra
            esté asignada.
          </p>
        </header>
        <Suspense fallback={<EsqueletoUbicaciones />}>
          <ContenidoUbicaciones />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
