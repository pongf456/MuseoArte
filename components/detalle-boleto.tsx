"use client"

import type { ReactNode } from "react"
import { Download, Printer, Ticket } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { formatearFecha, formatearFechaHora, formatearPrecio } from "@/lib/portal/formato"
import {
  ETIQUETAS_DIA,
  formatearHora,
  type DiaSemana,
} from "@/modules/guias/domain"
import type { BoletoDetalleDTO } from "@/modules/ventas/application"

export type BoletoDetalleUI = BoletoDetalleDTO & { qrDataUrl: string }

type DetalleBoletoProps = {
  boleto: BoletoDetalleUI
  /** Acciones adicionales de la pantalla (por ejemplo, cerrar o hacer otra consulta). */
  children?: ReactNode
}

function etiquetaTipoEntrada(boleto: BoletoDetalleUI): string {
  const { tag, discountPercentage } = boleto.ticketType
  return discountPercentage > 0
    ? `${tag} (${discountPercentage}% de descuento)`
    : tag
}

function DetalleBoleto({ boleto, children }: DetalleBoletoProps) {
  const idSeccionVisita = `visita-guiada-boleto-${boleto.id}`
  const diaTour = boleto.tour
    ? (ETIQUETAS_DIA[boleto.tour.horario.day as DiaSemana] ??
      "Día no disponible")
    : null

  function imprimir() {
    if (typeof window !== "undefined") window.print()
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Ticket aria-hidden="true" className="size-4 text-primary" />
          <CardTitle
            role="heading"
            aria-level={3}
            className="text-xl font-semibold"
          >
            Boleto #{boleto.id}
          </CardTitle>
          <Badge variant={boleto.incluyeVisitaGuiada ? "secondary" : "outline"}>
            {boleto.incluyeVisitaGuiada ? "Visita guiada" : "Sin visita guiada"}
          </Badge>
        </div>
        <CardDescription>
          {boleto.names} {boleto.surnames}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="grid gap-6 md:grid-cols-[10rem_minmax(0,1fr)]">
          <div className="flex flex-col items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={boleto.qrDataUrl}
              alt={`Código QR del boleto ${boleto.serial}`}
              width={160}
              height={160}
              className="size-40 rounded-lg border bg-background p-2"
            />
            <p className="text-center text-xs text-muted-foreground">
              El código QR contiene únicamente el serial firmado.
            </p>
          </div>

          <dl className="flex flex-col gap-3 text-sm">
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground">Serial</dt>
              <dd>
                <code className="block break-all rounded-md bg-muted px-2 py-1 font-mono text-xs">
                  {boleto.serial}
                </code>
              </dd>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Exposición</dt>
                <dd className="font-medium">{boleto.exhibition.title}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Tipo de entrada</dt>
                <dd className="font-medium">{etiquetaTipoEntrada(boleto)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Fecha de compra</dt>
                <dd className="font-medium">
                  {formatearFechaHora(boleto.purchasedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Fecha de visita</dt>
                <dd className="font-medium">
                  {formatearFecha(boleto.visitDate)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Precio unitario</dt>
                <dd className="font-medium">
                  {formatearPrecio(boleto.unitPrice)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Precio final</dt>
                <dd className="font-medium">
                  {formatearPrecio(boleto.finalPrice)}
                </dd>
              </div>
            </div>
          </dl>
        </div>

        <Separator />

        <section
          aria-labelledby={idSeccionVisita}
          className="flex flex-col gap-2"
        >
          <h4 id={idSeccionVisita} className="font-heading text-lg font-semibold">
            Visita guiada
          </h4>
          {boleto.incluyeVisitaGuiada ? (
            boleto.tour ? (
              <dl className="grid gap-3 rounded-lg bg-muted/50 p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Guía</dt>
                  <dd className="font-medium">
                    {boleto.tour.guia.names} {boleto.tour.guia.surnames}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Día y horario</dt>
                  <dd className="font-medium">
                    {diaTour} · {formatearHora(boleto.tour.horario.startTime)} –{" "}
                    {formatearHora(boleto.tour.horario.endTime)}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm leading-6 text-muted-foreground">
                Este boleto incluye visita guiada, pero no pudimos cargar los
                datos del tour.
              </p>
            )
          ) : (
            <p className="text-sm leading-6 text-muted-foreground">
              Este boleto no incluye visita guiada.
            </p>
          )}
        </section>

        <Separator className="print:hidden" />
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button type="button" onClick={imprimir}>
            <Printer data-icon="inline-start" aria-hidden="true" />
            Imprimir boleto
          </Button>
          <a
            href={boleto.qrDataUrl}
            download={`qr-${boleto.serial}.png`}
            className={buttonVariants({ variant: "outline" })}
          >
            <Download data-icon="inline-start" aria-hidden="true" />
            Descargar QR
          </a>
          {children}
        </div>
      </CardContent>
    </Card>
  )
}

export { DetalleBoleto }
