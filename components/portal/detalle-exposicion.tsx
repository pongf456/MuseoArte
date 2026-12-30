import Link from "next/link"
import { ArrowLeft, CalendarDays, Ticket } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ETIQUETAS_TIPO_EXPOSICION,
  ETIQUETAS_TIPO_OBRA,
} from "@/lib/portal/etiquetas"
import {
  formatearPrecioBase,
  formatearRangoFechas,
} from "@/lib/portal/formato"
import { INFORMACION_MUSEO } from "@/lib/portal/informacion-museo"
import type { ExposicionDetalle } from "@/modules/catalogo/domain"
import { EstadoSinObras } from "./estado-detalle-exposicion"

function DetalleExposicion({ exposicion }: { exposicion: ExposicionDetalle }) {
  const rangoFechas = formatearRangoFechas(exposicion)
  const precio = formatearPrecioBase(exposicion.ticketPrice)
  const { enlaces } = INFORMACION_MUSEO

  return (
    <div className="flex flex-col gap-10">
      <Link
        href={enlaces.exposiciones}
        className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Volver al catálogo
      </Link>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)] lg:items-start">
        <div className="flex flex-col gap-4">
          <div>
            <Badge variant="secondary">
              {ETIQUETAS_TIPO_EXPOSICION[exposicion.type]}
            </Badge>
          </div>
          <h1
            id="titulo-exposicion"
            className="font-heading text-4xl font-semibold tracking-tight sm:text-5xl"
          >
            {exposicion.title}
          </h1>
          <div className="flex flex-col gap-2 text-muted-foreground">
            <p className="flex items-start gap-2 text-base">
              <CalendarDays
                aria-hidden="true"
                className="mt-1 size-4 shrink-0 text-primary"
              />
              <span>{rangoFechas ?? "Exposición permanente"}</span>
            </p>
            <p className="flex items-start gap-2 text-base">
              <Ticket
                aria-hidden="true"
                className="mt-1 size-4 shrink-0 text-primary"
              />
              <span>
                Precio base:{" "}
                <strong className="font-medium text-foreground">
                  {precio}
                </strong>
              </span>
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-semibold">
              Planifica tu visita
            </CardTitle>
            <CardDescription>
              Asegura tu entrada o recorre la exposición con un guía.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex flex-col gap-2">
            <Link
              href={enlaces.comprarEntradas}
              className={buttonVariants({
                size: "lg",
                className: "w-full",
              })}
            >
              Comprar entrada
            </Link>
            <Link
              href={enlaces.reservarVisitas}
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className: "w-full",
              })}
            >
              Reservar visita guiada
            </Link>
          </CardFooter>
        </Card>
      </div>

      <section
        aria-labelledby="obras-exposicion"
        className="flex flex-col gap-5"
      >
        <div className="flex flex-col gap-1">
          <h2
            id="obras-exposicion"
            className="font-heading text-3xl font-semibold sm:text-4xl"
          >
            Obras de la exposición
          </h2>
          {exposicion.obras.length > 0 ? (
            <p className="max-w-2xl text-base leading-7 text-muted-foreground">
              Piezas que forman parte de esta exposición.
            </p>
          ) : null}
        </div>

        {exposicion.obras.length === 0 ? (
          <EstadoSinObras />
        ) : (
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {exposicion.obras.map((obra) => (
              <li key={obra.id} className="h-full">
                <Card className="h-full">
                  <CardHeader>
                    <div>
                      <Badge variant="outline">
                        {ETIQUETAS_TIPO_OBRA[obra.type]}
                      </Badge>
                    </div>
                    <CardTitle
                      role="heading"
                      aria-level={3}
                      className="text-xl font-semibold"
                    >
                      {obra.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <dl className="flex flex-col gap-2 text-sm">
                      <div className="flex items-baseline justify-between gap-3">
                        <dt className="text-muted-foreground">Autor</dt>
                        <dd className="text-right font-medium">
                          {obra.author}
                        </dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-3">
                        <dt className="text-muted-foreground">
                          Año de creación
                        </dt>
                        <dd className="font-medium">{obra.creationYear}</dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-3">
                        <dt className="text-muted-foreground">
                          Corriente artística
                        </dt>
                        <dd className="text-right font-medium">
                          {obra.artisticMovement}
                        </dd>
                      </div>
                    </dl>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export { DetalleExposicion }
