"use client";

import Link from "next/link";
import { CircleCheck, Download, Printer, Ticket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatearFecha, formatearPrecio } from "@/lib/portal/formato";
import {
  ETIQUETAS_DIA,
  etiquetaIdioma,
  formatearHora,
  type DiaSemana,
} from "@/modules/guias/domain";
import type {
  BoletoReservaTaquillaUI,
  TourConfirmacionTaquillaUI,
} from "./tipos-visita-guiada";

type ComprobanteReservaVisitaProps = {
  boletos: BoletoReservaTaquillaUI[];
  total: number;
  idTransaccion: string;
  tour: TourConfirmacionTaquillaUI;
  tituloExposicion: string;
  exhibitionId: number;
  fechaVisita: string;
  onNuevaReserva: () => void;
};

function ComprobanteReservaVisita({
  boletos,
  total,
  idTransaccion,
  tour,
  tituloExposicion,
  exhibitionId,
  fechaVisita,
  onNuevaReserva,
}: ComprobanteReservaVisitaProps) {
  function imprimir() {
    if (typeof window !== "undefined") window.print();
  }

  const dia =
    ETIQUETAS_DIA[tour.horario.day as DiaSemana] ?? "Día no disponible";
  const consultaHref = `/admin/reservas?fecha=${encodeURIComponent(fechaVisita)}&exposicion=${exhibitionId}`;

  return (
    <div className="flex flex-col gap-6">
      <div
        role="status"
        className="flex flex-col gap-3 rounded-xl border border-success/30 bg-success/5 p-5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <CircleCheck aria-hidden="true" className="size-5 text-success" />
          <h2
            id="titulo-paso-taquilla-visita"
            tabIndex={-1}
            className="font-heading text-3xl font-semibold outline-none"
          >
            Reserva confirmada
          </h2>
          <Badge variant="secondary">Pago simulado</Badge>
        </div>
        <p className="text-sm leading-6 text-muted-foreground">
          Comprobante de reserva de visita guiada: se{" "}
          {boletos.length === 1 ? "emitió" : "emitieron"} {boletos.length}{" "}
          {boletos.length === 1 ? "boleto" : "boletos"} para{" "}
          <strong className="font-medium text-foreground">
            {tituloExposicion}
          </strong>{" "}
          el {formatearFecha(fechaVisita)} por un total de{" "}
          <strong className="font-medium text-foreground">
            {formatearPrecio(total)}
          </strong>
          . El aviso de la visita queda disponible para el guía en «Mis
          visitas».
        </p>
        <p className="text-xs text-muted-foreground">
          Transacción {idTransaccion}. Este fue un pago simulado con fines de
          demostración: no se realizó ningún cargo real.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle
            role="heading"
            aria-level={3}
            className="text-xl font-semibold"
          >
            Datos del tour
          </CardTitle>
          <CardDescription>
            Información de la visita guiada reservada.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-3 rounded-lg bg-muted/50 p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Exposición</dt>
              <dd className="font-medium">{tituloExposicion}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Fecha de visita</dt>
              <dd className="font-medium">{formatearFecha(fechaVisita)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Guía</dt>
              <dd className="font-medium">
                {tour.guia.names} {tour.guia.surnames}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Día y horario</dt>
              <dd className="font-medium">
                {dia} · {formatearHora(tour.horario.startTime)} –{" "}
                {formatearHora(tour.horario.endTime)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Idioma</dt>
              <dd className="font-medium">
                {etiquetaIdioma(tour.idioma.tag)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Precio por boleto</dt>
              <dd className="font-medium">
                {formatearPrecio(boletos[0]?.finalPrice ?? 0)}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2 print:hidden">
        <Button type="button" onClick={imprimir}>
          <Printer data-icon="inline-start" aria-hidden="true" />
          Imprimir comprobante
        </Button>
        <Button type="button" variant="outline" onClick={onNuevaReserva}>
          Reservar otra visita
        </Button>
        <Link href={consultaHref} className={buttonVariants({ variant: "ghost" })}>
          Consultar reserva
        </Link>
      </div>

      <section
        aria-labelledby="boletos-visita-emitidos"
        className="flex flex-col gap-4"
      >
        <h3
          id="boletos-visita-emitidos"
          className="font-heading text-2xl font-semibold"
        >
          Boletos emitidos
        </h3>
        <ul className="grid gap-5 md:grid-cols-2">
          {boletos.map((boleto, indice) => (
            <li key={boleto.id}>
              <Card className="h-full">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Ticket aria-hidden="true" className="size-4 text-primary" />
                    <CardTitle
                      role="heading"
                      aria-level={4}
                      className="text-xl font-semibold"
                    >
                      Boleto {indice + 1} de {boletos.length}
                    </CardTitle>
                  </div>
                  <CardDescription>
                    {boleto.names} {boleto.surnames}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="flex flex-col items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={boleto.qrDataUrl}
                      alt={`Código QR del boleto ${boleto.serial}`}
                      width={160}
                      height={160}
                      className="size-40 rounded-lg border bg-background p-2"
                    />
                    <p className="text-xs text-muted-foreground">
                      El código QR contiene únicamente el serial firmado.
                    </p>
                  </div>

                  <dl className="flex flex-col gap-2 text-sm">
                    <div className="flex flex-col gap-0.5">
                      <dt className="text-muted-foreground">Serial</dt>
                      <dd>
                        <code className="block break-all rounded-md bg-muted px-2 py-1 font-mono text-xs">
                          {boleto.serial}
                        </code>
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-muted-foreground">Fecha de visita</dt>
                      <dd className="font-medium">
                        {formatearFecha(boleto.visitDate)}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-muted-foreground">Precio final</dt>
                      <dd className="font-medium">
                        {formatearPrecio(boleto.finalPrice)}
                      </dd>
                    </div>
                  </dl>

                  <a
                    href={boleto.qrDataUrl}
                    download={`qr-${boleto.serial}.png`}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    <Download data-icon="inline-start" aria-hidden="true" />
                    Descargar QR
                  </a>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export { ComprobanteReservaVisita };
