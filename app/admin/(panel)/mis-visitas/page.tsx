import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { CalendarClock, CircleAlert, Users } from "lucide-react"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { requerirRol } from "@/modules/identidad"
import {
  consultarMisVisitas,
  ETIQUETAS_DIA,
  formatearHora,
  type DiaSemana,
  type VisitaGuiadaDTO,
} from "@/modules/guias"

export const metadata: Metadata = {
  title: "Mis visitas",
}

function EsqueletoMisVisitas() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-56 w-full rounded-xl" />
    </div>
  )
}

function ErrorCargaMisVisitas() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No pudimos cargar tus visitas
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar las visitas guiadas asignadas. Recarga
        la página o inténtalo de nuevo en unos minutos.
      </p>
    </div>
  )
}

function diaLegible(day: number): string {
  return ETIQUETAS_DIA[day as DiaSemana] ?? "Día no disponible"
}

async function ContenidoMisVisitas() {
  await io()

  let visitas: VisitaGuiadaDTO[]
  try {
    const sesion = await requerirRol("guide")
    visitas = await consultarMisVisitas(sesion.id)
  } catch (error) {
    console.error("No se pudieron consultar las visitas asignadas", error)
    return <ErrorCargaMisVisitas />
  }

  if (visitas.length === 0) {
    return (
      <div
        role="status"
        className="flex flex-col items-start gap-2 rounded-xl border border-border bg-muted/40 p-6 text-sm"
      >
        <p className="font-medium">Aún no tienes visitas guiadas asignadas.</p>
        <p className="text-muted-foreground">
          Cuando el operador programe o reserve una visita en uno de tus tours,
          aparecerá en esta sección.
        </p>
      </div>
    )
  }

  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {visitas.map((visita) => (
        <li key={visita.id}>
          <Card className="h-full">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle
                  role="heading"
                  aria-level={2}
                  className="text-xl font-semibold"
                >
                  {diaLegible(visita.horario.day)}
                </CardTitle>
                <Badge variant="secondary">
                  Cupo máximo {visita.maxCapacity}
                </Badge>
              </div>
              <CardDescription>
                {visita.guia.names} {visita.guia.surnames}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="flex flex-col gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <CalendarClock
                    aria-hidden="true"
                    className="size-4 text-primary"
                  />
                  <dt className="sr-only">Horario</dt>
                  <dd className="font-medium">
                    {formatearHora(visita.horario.startTime)} –{" "}
                    {formatearHora(visita.horario.endTime)}
                  </dd>
                </div>
                <div className="flex items-center gap-2">
                  <Users aria-hidden="true" className="size-4 text-primary" />
                  <dt className="sr-only">Cupo</dt>
                  <dd className="text-muted-foreground">
                    Visita guiada asignada · Tour #{visita.id}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  )
}

export default function MisVisitasPage() {
  return (
    <RequerirRol roles={["guide"]}>
      <section
        aria-labelledby="mis-visitas-title"
        className="flex max-w-5xl flex-col gap-6"
      >
        <header className="flex flex-col gap-2">
          <h1
            id="mis-visitas-title"
            className="font-heading text-3xl font-semibold"
          >
            Mis visitas
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Consulta los tours y visitas guiadas que tienes asignados. Las
            reservas registradas en taquilla para tus tours quedan disponibles
            aquí como aviso para el guía.
          </p>
        </header>
        <Suspense fallback={<EsqueletoMisVisitas />}>
          <ContenidoMisVisitas />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
