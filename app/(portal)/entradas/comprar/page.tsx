import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { AsistenteCompraEntradas } from "@/components/portal/compra-entradas/asistente-compra-entradas";
import { EsqueletoCompraEntradas } from "@/components/portal/compra-entradas/esqueleto-compra-entradas";
import { EstadoErrorCompraEntradas } from "@/components/portal/compra-entradas/estado-compra-entradas";
import type { OpcionesCompraEntrada } from "@/components/portal/compra-entradas/tipos";
import { obtenerOpcionesCompraEntrada } from "@/modules/ventas";
import { comprarEntradaAction } from "./actions";

export const metadata: Metadata = {
  title: "Comprar entradas",
};

async function ContenidoCompraEntradas() {
  await io();

  let opciones: OpcionesCompraEntrada;
  try {
    opciones = await obtenerOpcionesCompraEntrada();
  } catch (error) {
    console.error("No se pudieron consultar las opciones de compra", error);
    return <EstadoErrorCompraEntradas />;
  }

  return (
    <AsistenteCompraEntradas
      exposiciones={opciones.exposiciones}
      tiposEntrada={opciones.tiposEntrada}
      accionComprar={comprarEntradaAction}
    />
  );
}

export default function ComprarEntradasPage() {
  return (
    <section
      aria-labelledby="comprar-entradas"
      className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col gap-2 print:hidden">
        <h1
          id="comprar-entradas"
          className="font-heading text-4xl font-semibold sm:text-5xl"
        >
          Comprar entradas
        </h1>
        <p className="max-w-2xl text-base leading-7 text-muted-foreground">
          Elige una exposición, selecciona la fecha y el tipo de entrada, e
          ingresa los datos de cada visitante. El pago es simulado y recibirás
          un boleto con serial y código QR por persona.
        </p>
      </div>
      <Suspense fallback={<EsqueletoCompraEntradas />}>
        <ContenidoCompraEntradas />
      </Suspense>
    </section>
  );
}
