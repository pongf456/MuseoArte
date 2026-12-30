import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { CircleAlert } from "lucide-react";
import { GestionReservas } from "@/components/admin/reservas/gestion-reservas";
import { RequerirRol } from "@/components/admin/requerir-rol";
import { Skeleton } from "@/components/ui/skeleton";
import {
  consultarBoletosOperador,
  hayFiltrosBoletosOperador,
  normalizarFiltrosBoletosOperador,
  obtenerOpcionesCompraEntrada,
  type BoletoResumenDTO,
  type ExposicionVenta,
  type TipoEntrada,
} from "@/modules/ventas";
import {
  cancelarReservaOperadorAction,
  consultarDetalleBoletoOperadorAction,
} from "./actions";

export const metadata: Metadata = {
  title: "Reservas",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function EsqueletoReservas() {
  return (
    <div aria-busy="true" className="flex flex-col gap-6">
      <Skeleton className="h-40 w-full rounded-xl" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </div>
  );
}

function ErrorCargaReservas() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No pudimos cargar las reservas
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar los boletos del museo. Recarga la
        página o inténtalo de nuevo en unos minutos.
      </p>
    </div>
  );
}

async function ContenidoReservas({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const filtros = normalizarFiltrosBoletosOperador({
    id: params.id,
    nombre: params.nombre,
    exposicion: params.exposicion,
    fecha: params.fecha,
    tipo: params.tipo,
  });
  const hayFiltros = hayFiltrosBoletosOperador(filtros);

  let boletos: BoletoResumenDTO[];
  let exposiciones: ExposicionVenta[];
  let tiposEntrada: TipoEntrada[];
  try {
    await io();
    const [lista, opciones] = await Promise.all([
      consultarBoletosOperador(filtros),
      obtenerOpcionesCompraEntrada(),
    ]);
    boletos = lista;
    exposiciones = opciones.exposiciones;
    tiposEntrada = opciones.tiposEntrada;
  } catch (error) {
    console.error("No se pudieron consultar los boletos", error);
    return <ErrorCargaReservas />;
  }

  return (
    <GestionReservas
      key={`${filtros.id ?? ""}|${filtros.nombre ?? ""}|${filtros.exhibitionId ?? ""}|${filtros.visitDate ?? ""}|${filtros.ticketTypeId ?? ""}`}
      filtros={filtros}
      boletos={boletos}
      exposiciones={exposiciones.map(({ id, title }) => ({ id, title }))}
      tiposEntrada={tiposEntrada.map(({ id, tag }) => ({ id, tag }))}
      hayFiltros={hayFiltros}
      accionConsultarDetalle={consultarDetalleBoletoOperadorAction}
      accionCancelarReserva={cancelarReservaOperadorAction}
    />
  );
}

export default function ReservasPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <RequerirRol roles={["operator"]}>
      <section
        aria-labelledby="reservas-title"
        className="flex max-w-6xl flex-col gap-6"
      >
        <header className="flex flex-col gap-2 print:hidden">
          <h1
            id="reservas-title"
            className="font-heading text-3xl font-semibold"
          >
            Reservas
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Consulta y filtra los boletos y reservas emitidos. Abre el detalle
            de un boleto para ver su serial, código QR y, si aplica, los datos
            de la visita guiada.
          </p>
        </header>
        <Suspense fallback={<EsqueletoReservas />}>
          <ContenidoReservas searchParams={searchParams} />
        </Suspense>
      </section>
    </RequerirRol>
  );
}
