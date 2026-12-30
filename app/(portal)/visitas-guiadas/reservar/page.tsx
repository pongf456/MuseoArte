import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { AsistenteReservaVisitas } from "@/components/portal/reserva-visitas/asistente-reserva-visitas";
import { EsqueletoReservaVisitas } from "@/components/portal/reserva-visitas/esqueleto-reserva-visitas";
import { EstadoErrorReservaVisitas } from "@/components/portal/reserva-visitas/estado-reserva-visitas";
import type { OpcionesReservaVisitasUI } from "@/components/portal/reserva-visitas/tipos";
import { obtenerOpcionesReservaVisitaGuiada } from "@/modules/ventas";
import {
  consultarToursReservaAction,
  reservarVisitaGuiadaAction,
} from "./actions";

export const metadata: Metadata = {
  title: "Reservar visita guiada",
};

async function ContenidoReservaVisitas() {
  await io();

  let opciones: OpcionesReservaVisitasUI;
  try {
    opciones = await obtenerOpcionesReservaVisitaGuiada();
  } catch (error) {
    console.error("No se pudieron consultar las opciones de reserva", error);
    return <EstadoErrorReservaVisitas />;
  }

  return (
    <AsistenteReservaVisitas
      exposiciones={opciones.exposiciones}
      tiposEntrada={opciones.tiposEntrada}
      idiomas={opciones.idiomas}
      accionConsultarTours={consultarToursReservaAction}
      accionReservar={reservarVisitaGuiadaAction}
    />
  );
}

export default function ReservarVisitaGuiadaPage() {
  return (
    <section
      aria-labelledby="reservar-visita"
      className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col gap-2 print:hidden">
        <h1
          id="reservar-visita"
          className="font-heading text-4xl font-semibold sm:text-5xl"
        >
          Reservar visita guiada
        </h1>
        <p className="max-w-2xl text-base leading-7 text-muted-foreground">
          Elige la exposición, la fecha, el idioma y un tour con cupo
          disponible. Registra a los visitantes, completa el pago simulado y
          recibe un boleto con serial y código QR por persona. El museo
          confirmará tu reserva al guía asignado.
        </p>
      </div>
      <Suspense fallback={<EsqueletoReservaVisitas />}>
        <ContenidoReservaVisitas />
      </Suspense>
    </section>
  );
}
