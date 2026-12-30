import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ETIQUETAS_DIA, etiquetaIdioma, formatearHora, type DiaSemana } from "@/modules/guias/domain";
import {
  formatearFecha,
  formatearPrecio,
  formatearRangoFechas,
} from "@/lib/portal/formato";
import {
  calcularPrecioEntrada,
  redondearImporte,
  type ExposicionVenta,
  type TipoEntrada,
} from "@/modules/ventas/domain";
import type { IdiomaReservaUI, TourDisponibleUI } from "./tipos";

type ResumenReservaVisitaProps = {
  exposicion: ExposicionVenta | null;
  fechaVisita: string;
  idioma: IdiomaReservaUI | null;
  tour: TourDisponibleUI | null;
  tipoEntrada: TipoEntrada | null;
  cantidad: number;
};

function diaLegible(day: number): string {
  return ETIQUETAS_DIA[day as DiaSemana] ?? "Día no disponible";
}

function ResumenReservaVisita({
  exposicion,
  fechaVisita,
  idioma,
  tour,
  tipoEntrada,
  cantidad,
}: ResumenReservaVisitaProps) {
  let precio = null;
  if (exposicion && tipoEntrada) {
    try {
      precio = calcularPrecioEntrada(
        exposicion.ticketPrice,
        tipoEntrada.discountPercentage,
      );
    } catch {
      precio = null;
    }
  }
  const cantidadValida =
    Number.isInteger(cantidad) && cantidad >= 1 && cantidad <= 10;
  const total =
    precio && cantidadValida
      ? redondearImporte(precio.final * cantidad)
      : null;

  return (
    <aside aria-labelledby="resumen-reserva" className="lg:sticky lg:top-6">
      <Card>
        <CardHeader>
          <CardTitle
            id="resumen-reserva"
            role="heading"
            aria-level={2}
            className="text-xl font-semibold"
          >
            Resumen de la reserva
          </CardTitle>
          <CardDescription>
            Revisa tu selección antes de confirmar el pago.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          <dl className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted-foreground">Exposición</dt>
              <dd className="text-right font-medium">
                {exposicion ? exposicion.title : "Sin seleccionar"}
              </dd>
            </div>
            {exposicion && exposicion.type === "temporary" ? (
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground">Vigencia</dt>
                <dd className="text-right text-xs text-muted-foreground">
                  {formatearRangoFechas(exposicion)}
                </dd>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted-foreground">Fecha de visita</dt>
              <dd className="text-right font-medium">
                {fechaVisita ? formatearFecha(fechaVisita) : "Sin seleccionar"}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted-foreground">Idioma</dt>
              <dd className="text-right font-medium">
                {idioma ? etiquetaIdioma(idioma.tag) : "Sin seleccionar"}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground">Tour guiado</dt>
              <dd className="font-medium">
                {tour
                  ? `${tour.guia.names} ${tour.guia.surnames}`
                  : "Sin seleccionar"}
              </dd>
              {tour ? (
                <dd className="text-xs text-muted-foreground">
                  {diaLegible(tour.horario.day)} ·{" "}
                  {formatearHora(tour.horario.startTime)} –{" "}
                  {formatearHora(tour.horario.endTime)} ·{" "}
                  {tour.cupoRestante === 1
                    ? "1 cupo restante"
                    : `${tour.cupoRestante} cupos restantes`}
                </dd>
              ) : null}
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted-foreground">Tipo de entrada</dt>
              <dd className="text-right font-medium">
                {tipoEntrada
                  ? tipoEntrada.discountPercentage > 0
                    ? `${tipoEntrada.tag} (${tipoEntrada.discountPercentage} % desc.)`
                    : tipoEntrada.tag
                  : "Sin seleccionar"}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted-foreground">Visitantes</dt>
              <dd className="text-right font-medium">{cantidad}</dd>
            </div>
          </dl>

          <Separator />

          {precio && total !== null ? (
            <dl className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground">Precio unitario</dt>
                <dd className="font-medium">
                  {formatearPrecio(precio.unitario)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground">Descuento</dt>
                <dd className="font-medium">
                  {precio.descuento > 0
                    ? `− ${formatearPrecio(precio.descuento)}`
                    : "Sin descuento"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground">Precio por boleto</dt>
                <dd className="font-medium">
                  {formatearPrecio(precio.final)}
                </dd>
              </div>
              <Separator />
              <div className="flex items-baseline justify-between gap-3 text-base">
                <dt className="font-medium">Total</dt>
                <dd className="font-heading text-xl font-semibold">
                  {formatearPrecio(total)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm leading-6 text-muted-foreground">
              Completa exposición, tipo de entrada y visitantes para ver el
              precio.
            </p>
          )}
        </CardContent>
      </Card>
    </aside>
  );
}

export { ResumenReservaVisita, diaLegible };
