import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { CircleAlert } from "lucide-react";
import { GestionTaquilla } from "@/components/admin/taquilla/gestion-taquilla";
import { GestionReservaVisita } from "@/components/admin/taquilla/gestion-reserva-visita";
import type { OpcionesVisitaGuiadaTaquillaUI } from "@/components/admin/taquilla/tipos-visita-guiada";
import { RequerirRol } from "@/components/admin/requerir-rol";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  obtenerOpcionesCompraEntrada,
  obtenerOpcionesReservaVisitaGuiada,
  type ExposicionVenta,
  type TipoEntrada,
} from "@/modules/ventas";
import { venderEntradaTaquillaAction } from "./actions";
import {
  consultarToursTaquillaAction,
  reservarVisitaTaquillaAction,
} from "./visita-guiada-actions";

export const metadata: Metadata = {
  title: "Taquilla",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type ModoTaquilla = "venta" | "visita-guiada";

function EsqueletoTaquilla() {
  return (
    <div aria-busy="true" className="flex flex-col gap-6">
      <Skeleton className="h-16 w-full rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,21rem)]">
        <Skeleton className="h-96 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </div>
  );
}

function ErrorCargaTaquilla({ modo }: { modo: ModoTaquilla }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No pudimos cargar la taquilla
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        {modo === "visita-guiada"
          ? "Ocurrió un problema al consultar las exposiciones, los tipos de entrada y los idiomas para visitas guiadas. Recarga la página o inténtalo de nuevo en unos minutos."
          : "Ocurrió un problema al consultar las exposiciones y tipos de entrada. Recarga la página o inténtalo de nuevo en unos minutos."}
      </p>
    </div>
  );
}

function ModosTaquilla({ modo }: { modo: ModoTaquilla }) {
  return (
    <nav aria-label="Modo de taquilla" className="w-fit print:hidden">
      <ul className="inline-flex rounded-lg border bg-muted/40 p-1">
        <li>
          <Link
            href="/admin/taquilla"
            aria-current={modo === "venta" ? "page" : undefined}
            className={cn(
              buttonVariants({
                variant: modo === "venta" ? "default" : "ghost",
                size: "sm",
              }),
            )}
          >
            Venta de entradas
          </Link>
        </li>
        <li>
          <Link
            href="/admin/taquilla?modo=visita-guiada"
            aria-current={modo === "visita-guiada" ? "page" : undefined}
            className={cn(
              buttonVariants({
                variant: modo === "visita-guiada" ? "default" : "ghost",
                size: "sm",
              }),
            )}
          >
            Reserva de visita guiada
          </Link>
        </li>
      </ul>
    </nav>
  );
}

async function ContenidoVentaTaquilla() {
  let exposiciones: ExposicionVenta[];
  let tiposEntrada: TipoEntrada[];
  try {
    const opciones = await obtenerOpcionesCompraEntrada();
    exposiciones = opciones.exposiciones;
    tiposEntrada = opciones.tiposEntrada;
  } catch (error) {
    console.error("No se pudieron consultar las opciones de taquilla", error);
    return <ErrorCargaTaquilla modo="venta" />;
  }

  return (
    <GestionTaquilla
      exposiciones={exposiciones}
      tiposEntrada={tiposEntrada}
      accionVender={venderEntradaTaquillaAction}
    />
  );
}

async function ContenidoVisitaGuiadaTaquilla() {
  let opciones: OpcionesVisitaGuiadaTaquillaUI;
  try {
    opciones = await obtenerOpcionesReservaVisitaGuiada();
  } catch (error) {
    console.error(
      "No se pudieron consultar las opciones de reserva de visita guiada",
      error,
    );
    return <ErrorCargaTaquilla modo="visita-guiada" />;
  }

  return (
    <GestionReservaVisita
      exposiciones={opciones.exposiciones}
      tiposEntrada={opciones.tiposEntrada}
      idiomas={opciones.idiomas}
      accionConsultarTours={consultarToursTaquillaAction}
      accionReservar={reservarVisitaTaquillaAction}
    />
  );
}

async function ContenidoTaquilla({
  searchParams,
}: {
  searchParams?: SearchParams;
}) {
  await io();
  const params = searchParams ? await searchParams : {};
  const modo: ModoTaquilla =
    params.modo === "visita-guiada" ? "visita-guiada" : "venta";

  return (
    <>
      <ModosTaquilla modo={modo} />
      {modo === "visita-guiada" ? (
        <ContenidoVisitaGuiadaTaquilla />
      ) : (
        <ContenidoVentaTaquilla />
      )}
    </>
  );
}

export default function TaquillaPage({
  searchParams,
}: {
  searchParams?: SearchParams;
}) {
  return (
    <RequerirRol roles={["operator"]}>
      <section
        aria-labelledby="taquilla-title"
        className="flex max-w-6xl flex-col gap-6"
      >
        <header className="flex flex-col gap-2 print:hidden">
          <h1 id="taquilla-title" className="font-heading text-3xl font-semibold">
            Taquilla
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Vende entradas presencialmente y registra reservas de visitas
            guiadas. Selecciona la exposición y la fecha, registra a cada
            visitante, procesa el pago simulado y emite los boletos con serial
            firmado y código QR imprimible.
          </p>
        </header>
        <Suspense fallback={<EsqueletoTaquilla />}>
          <ContenidoTaquilla searchParams={searchParams} />
        </Suspense>
      </section>
    </RequerirRol>
  );
}
