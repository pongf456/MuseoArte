"use client";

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
import type { BoletoConfirmacionTaquillaUI } from "./tipos";

type ComprobanteTaquillaProps = {
  boletos: BoletoConfirmacionTaquillaUI[];
  total: number;
  idTransaccion: string;
  tituloExposicion: string;
  etiquetaTipoEntrada: string;
  fechaVisita: string;
  onNuevaVenta: () => void;
};

function ComprobanteTaquilla({
  boletos,
  total,
  idTransaccion,
  tituloExposicion,
  etiquetaTipoEntrada,
  fechaVisita,
  onNuevaVenta,
}: ComprobanteTaquillaProps) {
  function imprimir() {
    if (typeof window !== "undefined") window.print();
  }

  return (
    <div className="flex flex-col gap-6">
      <div
        role="status"
        className="flex flex-col gap-3 rounded-xl border border-success/30 bg-success/5 p-5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <CircleCheck aria-hidden="true" className="size-5 text-success" />
          <h2
            id="titulo-paso-taquilla"
            tabIndex={-1}
            className="font-heading text-3xl font-semibold outline-none"
          >
            Comprobante de venta
          </h2>
          <Badge variant="secondary">Pago simulado</Badge>
        </div>
        <p className="text-sm leading-6 text-muted-foreground">
          Se emitieron {boletos.length}{" "}
          {boletos.length === 1 ? "boleto" : "boletos"} para{" "}
          <strong className="font-medium text-foreground">
            {tituloExposicion}
          </strong>{" "}
          el {formatearFecha(fechaVisita)} por un total de{" "}
          <strong className="font-medium text-foreground">
            {formatearPrecio(total)}
          </strong>
          . Entrega el serial y el código QR de cada visitante.
        </p>
        <p className="text-xs text-muted-foreground">
          Tipo de entrada: {etiquetaTipoEntrada}. Transacción {idTransaccion}.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 print:hidden">
        <Button type="button" onClick={imprimir}>
          <Printer data-icon="inline-start" aria-hidden="true" />
          Imprimir comprobante
        </Button>
        <Button type="button" variant="outline" onClick={onNuevaVenta}>
          Nueva venta
        </Button>
      </div>

      <section aria-labelledby="boletos-taquilla-emitidos" className="flex flex-col gap-4">
        <h3
          id="boletos-taquilla-emitidos"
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

export { ComprobanteTaquilla };
