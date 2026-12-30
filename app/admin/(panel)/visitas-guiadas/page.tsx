import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { CircleAlert } from "lucide-react"
import { GestionVisitasGuiadas } from "@/components/admin/visitas-guiadas/gestion-visitas-guiadas"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { Skeleton } from "@/components/ui/skeleton"
import {
  consultarVisitasGuiadas,
  type DatosGestionVisitasGuiadasDTO,
} from "@/modules/guias"
import { programarVisitaGuiadaAction } from "./actions"

export const metadata: Metadata = {
  title: "Visitas guiadas",
}

function EsqueletoVisitasGuiadas() {
  return (
    <div
      aria-busy="true"
      className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]"
    >
      <Skeleton className="h-96 w-full rounded-xl" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-56 w-full rounded-xl" />
      </div>
    </div>
  )
}

function ErrorCargaVisitasGuiadas() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No pudimos cargar las visitas guiadas
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar las visitas guiadas del museo.
        Recarga la página o inténtalo de nuevo en unos minutos.
      </p>
    </div>
  )
}

async function ContenidoVisitasGuiadas() {
  await io()

  let datos: DatosGestionVisitasGuiadasDTO
  try {
    datos = await consultarVisitasGuiadas()
  } catch (error) {
    console.error("No se pudieron consultar las visitas guiadas", error)
    return <ErrorCargaVisitasGuiadas />
  }

  return (
    <GestionVisitasGuiadas
      datosIniciales={datos}
      accionProgramar={programarVisitaGuiadaAction}
    />
  )
}

export default function VisitasGuiadasPage() {
  return (
    <RequerirRol roles={["operator"]}>
      <section
        aria-labelledby="visitas-guiadas-title"
        className="flex max-w-5xl flex-col gap-6"
      >
        <header className="flex flex-col gap-2">
          <h1
            id="visitas-guiadas-title"
            className="font-heading text-3xl font-semibold"
          >
            Visitas guiadas
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Programa visitas guiadas combinando un guía registrado con un
            horario existente y su cupo máximo de asistentes. Cada visita queda
            disponible para el guía asignado.
          </p>
        </header>
        <Suspense fallback={<EsqueletoVisitasGuiadas />}>
          <ContenidoVisitasGuiadas />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
