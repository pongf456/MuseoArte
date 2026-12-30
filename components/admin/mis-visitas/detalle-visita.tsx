import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatearFecha } from "@/lib/portal/formato"
import {
  ETIQUETAS_DIA,
  formatearHora,
  type DiaSemana,
} from "@/modules/guias/domain"
import {
  calcularCupoRestante,
  type DetalleVisitaAsignadaDTO,
} from "@/modules/guias/application"

type DetalleVisitaProps = {
  visita: DetalleVisitaAsignadaDTO
}

function diaLegible(day: number): string {
  return ETIQUETAS_DIA[day as DiaSemana] ?? "Día no disponible"
}

/** Detalle de solo lectura de una visita guiada asignada al guía. */
export function DetalleVisita({ visita }: DetalleVisitaProps) {
  const cupoDisponible = calcularCupoRestante(
    visita.maxCapacity,
    visita.boletosReservados,
  )

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div>
        <Link
          href="/admin/mis-visitas"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Volver a mis visitas
        </Link>
      </div>

      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold">
          Visita guiada · {diaLegible(visita.horario.day)}
        </h1>
        <p className="text-sm text-muted-foreground">Tour #{visita.id}</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Horario y cupo</CardTitle>
          <CardDescription>
            {visita.guia.names} {visita.guia.surnames}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Día</dt>
              <dd className="font-medium">
                {diaLegible(visita.horario.day)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Horario</dt>
              <dd className="font-medium">
                {formatearHora(visita.horario.startTime)} –{" "}
                {formatearHora(visita.horario.endTime)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Guía</dt>
              <dd className="font-medium">
                {visita.guia.names} {visita.guia.surnames}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Cupo máximo</dt>
              <dd className="font-medium">{visita.maxCapacity}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Reservas</dt>
              <dd className="font-medium">{visita.boletosReservados}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Cupos disponibles</dt>
              <dd className="font-medium">{cupoDisponible}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <section aria-labelledby="reservas-visita-title" className="flex flex-col gap-3">
        <h2
          id="reservas-visita-title"
          className="font-heading text-2xl font-semibold"
        >
          Reservas
        </h2>
        {visita.reservas.length === 0 ? (
          <p
            role="status"
            className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground"
          >
            Aún no hay reservas registradas para esta visita.
          </p>
        ) : (
          <Table>
            <TableCaption>Reservas asociadas a esta visita guiada.</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha de visita</TableHead>
                <TableHead>Visitante</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visita.reservas.map((reserva) => (
                <TableRow key={reserva.id}>
                  <TableCell>{formatearFecha(reserva.visitDate)}</TableCell>
                  <TableCell>
                    {reserva.names} {reserva.surnames}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  )
}
