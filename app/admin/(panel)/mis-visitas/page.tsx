import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import Link from "next/link"
import { CalendarClock, CircleAlert, Users } from "lucide-react"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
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
  calcularCupoRestante,
  consultarMisVisitas,
  ETIQUETAS_DIA,
  formatearHora,
  type DatosMisVisitasDTO,
  type DiaSemana,
  type VisitaGuiadaAsignadaDTO,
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

function AvisoGuiaSinConfigurar() {
  return (
    <div
      role="status"
      className="flex flex-col items-start gap-2 rounded-xl border border-border bg-muted/40 p-6 text-sm"
    >
      <p className="font-medium">Tu cuenta aún no está configurada como guía.</p>
      <p className="text-muted-foreground">
        Un operador debe registrar tu usuario como guía para que puedas recibir
        visitas guiadas asignadas. Mientras tanto, esta lista permanece vacía.
      </p>
    </div>
  )
}

function diaLegible(day: number): string {
  return ETIQUETAS_DIA[day as DiaSemana] ?? "Día no disponible"
}

function TarjetaVisita({ visita }: { visita: VisitaGuiadaAsignadaDTO }) {
  const cupoDisponible = calcularCupoRestante(
    visita.maxCapacity,
    visita.boletosReservados,
  )
  return (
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
          <Badge variant="secondary">Cupo máximo {visita.maxCapacity}</Badge>
        </div>
        <CardDescription>
          {visita.guia.names} {visita.guia.surnames}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex items-center gap-2">
            <CalendarClock aria-hidden="true" className="size-4 text-primary" />
            <dt className="sr-only">Horario</dt>
            <dd className="font-medium">
              {formatearHora(visita.horario.startTime)} –{" "}
              {formatearHora(visita.horario.endTime)}
            </dd>
          </div>
          <div className="flex items-center gap-2">
            <Users aria-hidden="true" className="size-4 text-primary" />
            <dt className="sr-only">Reservas</dt>
            <dd className="text-muted-foreground">
              Reservas: {visita.boletosReservados} · Cupos disponibles:{" "}
              {cupoDisponible} · Tour #{visita.id}
            </dd>
          </div>
        </dl>
        <div>
          <Link
            href={`/admin/mis-visitas/${visita.id}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Ver detalle
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}

async function ContenidoMisVisitas() {
  await io()

  let datos: DatosMisVisitasDTO
  try {
    const sesion = await requerirRol("guide")
    datos = await consultarMisVisitas(sesion.id)
  } catch (error) {
    console.error("No se pudieron consultar las visitas asignadas", error)
    return <ErrorCargaMisVisitas />
  }

  if (!datos.guia) {
    return <AvisoGuiaSinConfigurar />
  }

  if (datos.visitas.length === 0) {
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
      {datos.visitas.map((visita) => (
        <li key={visita.id}>
          <TarjetaVisita visita={visita} />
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
