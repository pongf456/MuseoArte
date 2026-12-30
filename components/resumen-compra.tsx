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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type ResumenCompraProps = {
  exposicion: ExposicionVenta | null;
  fechaVisita: string;
  tipoEntrada: TipoEntrada | null;
  cantidad: number;
  titulo?: string;
  detalles?: { etiqueta: string; valor: string }[];
};

function ResumenCompra({
  exposicion,
  fechaVisita,
  tipoEntrada,
  cantidad,
  titulo = "Resumen de la compra",
  detalles = [],
}: ResumenCompraProps) {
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
    <aside aria-labelledby="resumen-compra" className="lg:sticky lg:top-6">
      <Card>
        <CardHeader>
          <CardTitle
            id="resumen-compra"
            role="heading"
            aria-level={2}
            className="text-xl font-semibold"
          >
            {titulo}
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
            {detalles.map((detalle) => (
              <div
                key={detalle.etiqueta}
                className="flex items-baseline justify-between gap-3"
              >
                <dt className="text-muted-foreground">{detalle.etiqueta}</dt>
                <dd className="text-right font-medium">{detalle.valor}</dd>
              </div>
            ))}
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
              Completa exposición, fecha y tipo de entrada para ver el precio.
            </p>
          )}
        </CardContent>
      </Card>
    </aside>
  );
}

export { ResumenCompra };
