import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { CircleAlert } from "lucide-react"
import { GestionMiHorario } from "@/components/admin/mi-horario/gestion-mi-horario"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { Skeleton } from "@/components/ui/skeleton"
import { requerirRol } from "@/modules/identidad"
import {
  consultarBloquesTrabajo,
  type DatosBloquesTrabajoDTO,
} from "@/modules/guias"
import { seleccionarBloquesTrabajoAction } from "./actions"

export const metadata: Metadata = {
  title: "Mi horario",
}

function EsqueletoMiHorario() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  )
}

function ErrorCargaMiHorario() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No pudimos cargar tu horario
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar los bloques de trabajo. Recarga la
        página o inténtalo de nuevo en unos minutos.
      </p>
    </div>
  )
}

async function ContenidoMiHorario() {
  await io()

  let datos: DatosBloquesTrabajoDTO
  try {
    const sesion = await requerirRol("guide")
    datos = await consultarBloquesTrabajo(sesion.id)
  } catch (error) {
    console.error("No se pudieron consultar los bloques de trabajo", error)
    return <ErrorCargaMiHorario />
  }

  return (
    <GestionMiHorario
      datosIniciales={datos}
      accionSeleccionar={seleccionarBloquesTrabajoAction}
    />
  )
}

export default function MiHorarioPage() {
  return (
    <RequerirRol roles={["guide"]}>
      <section
        aria-labelledby="mi-horario-title"
        className="flex max-w-5xl flex-col gap-6"
      >
        <header className="flex flex-col gap-2">
          <h1
            id="mi-horario-title"
            className="font-heading text-3xl font-semibold"
          >
            Mi horario
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Consulta los bloques semanales definidos por el operador y
            selecciona aquellos en los que puedes guiar visitas, indicando el
            cupo máximo de asistentes.
          </p>
        </header>
        <Suspense fallback={<EsqueletoMiHorario />}>
          <ContenidoMiHorario />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
