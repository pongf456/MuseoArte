import Link from "next/link"
import { ArrowRight, CalendarDays, Ticket } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ETIQUETAS_TIPO_EXPOSICION } from "@/lib/portal/etiquetas"
import { formatearPrecioBase, formatearRangoFechas } from "@/lib/portal/formato"
import type { ExposicionCatalogo } from "@/modules/catalogo/domain/exposicion"

function TarjetaExposicion({
  exposicion,
}: {
  exposicion: ExposicionCatalogo
}) {
  const rangoFechas = formatearRangoFechas(exposicion)
  const precio = formatearPrecioBase(exposicion.ticketPrice)

  return (
    <Link
      href={`/exposiciones/${exposicion.id}`}
      className="group block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Card className="h-full transition-colors group-hover:bg-muted/40">
        <CardHeader>
          <div>
            <Badge variant="secondary">
              {ETIQUETAS_TIPO_EXPOSICION[exposicion.type]}
            </Badge>
          </div>
          <CardTitle
            role="heading"
            aria-level={3}
            className="text-xl font-semibold"
          >
            {exposicion.title}
          </CardTitle>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col gap-2 text-muted-foreground">
          {rangoFechas ? (
            <p className="flex items-start gap-2 text-sm">
              <CalendarDays
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-primary"
              />
              <span>{rangoFechas}</span>
            </p>
          ) : null}
          <p className="flex items-center gap-2 text-sm">
            <Ticket
              aria-hidden="true"
              className="size-4 shrink-0 text-primary"
            />
            <span>
              Precio base:{" "}
              <strong className="font-medium text-foreground">{precio}</strong>
            </span>
          </p>
        </CardContent>

        <CardFooter className="mt-auto text-sm font-medium text-primary">
          <span className="inline-flex items-center gap-1.5">
            Ver exposición
            <ArrowRight aria-hidden="true" className="size-4" />
          </span>
        </CardFooter>
      </Card>
    </Link>
  )
}

export { TarjetaExposicion }
