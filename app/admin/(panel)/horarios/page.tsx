import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { CircleAlert } from "lucide-react"
import { GestionHorarios } from "@/components/admin/horarios/gestion-horarios"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { Skeleton } from "@/components/ui/skeleton"
import { consultarHorarios, type HorarioDTO } from "@/modules/guias"
import { registrarHorarioAction } from "./actions"

export const metadata: Metadata = {
  title: "Horarios",
}

function EsqueletoHorarios() {
  return (
    <div
      aria-busy="true"
      className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]"
    >
      <Skeleton className="h-80 w-full rounded-xl" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-56 w-full rounded-xl" />
      </div>
    </div>
  )
}

function ErrorCargaHorarios() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No pudimos cargar los horarios
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar los horarios del museo. Recarga la
        página o inténtalo de nuevo en unos minutos.
      </p>
    </div>
  )
}

async function ContenidoHorarios() {
  await io()

  let horarios: HorarioDTO[]
  try {
    horarios = await consultarHorarios()
  } catch (error) {
    console.error("No se pudieron consultar los horarios", error)
    return <ErrorCargaHorarios />
  }

  return (
    <GestionHorarios
      horariosIniciales={horarios}
      accionRegistrar={registrarHorarioAction}
    />
  )
}

export default function HorariosPage() {
  return (
    <RequerirRol roles={["operator"]}>
      <section
        aria-labelledby="horarios-title"
        className="flex max-w-5xl flex-col gap-6"
      >
        <header className="flex flex-col gap-2">
          <h1
            id="horarios-title"
            className="font-heading text-3xl font-semibold"
          >
            Horarios
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Registra y consulta los bloques semanales de horarios para visitas
            guiadas. El cupo de cada visita se define en las visitas guiadas.
          </p>
        </header>
        <Suspense fallback={<EsqueletoHorarios />}>
          <ContenidoHorarios />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
