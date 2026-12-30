"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CircleAlert, CircleCheck, SearchIcon, SearchX, Ticket } from "lucide-react";
import { DetalleBoleto } from "@/components/detalle-boleto";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatearFecha, formatearPrecio } from "@/lib/portal/formato";
import type { BoletoResumenDTO } from "@/modules/ventas/application";
import type {
  ExposicionVenta,
  FiltrosBoletosOperador,
  TipoEntrada,
} from "@/modules/ventas/domain";
import {
  MENSAJE_ERROR_CANCELACION,
  evaluarCancelacionVisitaGuiada,
  fechaHoyMuseo,
} from "@/modules/ventas/domain";
import type {
  ResultadoCancelarReservaOperadorUI,
  ResultadoDetalleBoletoOperadorUI,
} from "./tipos";

const ESTILO_SELECT =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";

type GestionReservasProps = {
  filtros: FiltrosBoletosOperador;
  boletos: BoletoResumenDTO[];
  exposiciones: Pick<ExposicionVenta, "id" | "title">[];
  tiposEntrada: Pick<TipoEntrada, "id" | "tag">[];
  hayFiltros: boolean;
  accionConsultarDetalle: (
    id: unknown,
  ) => Promise<ResultadoDetalleBoletoOperadorUI>;
  accionCancelarReserva?: (
    id: unknown,
  ) => Promise<ResultadoCancelarReservaOperadorUI>;
};

function GestionReservas({
  filtros,
  boletos,
  exposiciones,
  tiposEntrada,
  hayFiltros,
  accionConsultarDetalle,
  accionCancelarReserva,
}: GestionReservasProps) {
  const [detalleBoleto, setDetalleBoleto] = useState<
    Extract<ResultadoDetalleBoletoOperadorUI, { ok: true }>["boleto"] | null
  >(null);
  const [cargandoId, setCargandoId] = useState<number | null>(null);
  const [errorDetalle, setErrorDetalle] = useState<string | null>(null);
  const [idsCancelados, setIdsCancelados] = useState<ReadonlySet<number>>(
    () => new Set(),
  );
  const [confirmandoCancelacion, setConfirmandoCancelacion] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [errorCancelacion, setErrorCancelacion] = useState<string | null>(null);
  const [cancelacionExitosa, setCancelacionExitosa] = useState<Extract<
    ResultadoCancelarReservaOperadorUI,
    { ok: true }
  > | null>(null);
  const detalleRef = useRef<HTMLElement>(null);
  const cargandoRef = useRef(false);
  const cancelandoRef = useRef(false);

  useEffect(() => {
    if (detalleBoleto) {
      detalleRef.current?.focus();
    }
  }, [detalleBoleto]);

  async function verDetalle(id: number) {
    if (cargandoRef.current) return;
    cargandoRef.current = true;
    setCargandoId(id);
    setErrorDetalle(null);
    setConfirmandoCancelacion(false);
    setErrorCancelacion(null);
    setCancelacionExitosa(null);
    try {
      const respuesta = await accionConsultarDetalle(id);
      if (respuesta.ok) {
        setDetalleBoleto(respuesta.boleto);
      } else {
        setDetalleBoleto(null);
        setErrorDetalle(respuesta.mensaje);
      }
    } catch {
      setDetalleBoleto(null);
      setErrorDetalle(
        "No pudimos consultar el boleto. Inténtalo de nuevo.",
      );
    } finally {
      cargandoRef.current = false;
      setCargandoId(null);
    }
  }

  function cerrarDetalle() {
    setDetalleBoleto(null);
    setErrorDetalle(null);
    setConfirmandoCancelacion(false);
    setErrorCancelacion(null);
  }

  async function cancelarReserva() {
    if (
      !detalleBoleto ||
      !accionCancelarReserva ||
      cancelando ||
      cancelandoRef.current
    ) {
      return;
    }

    cancelandoRef.current = true;
    setCancelando(true);
    setErrorCancelacion(null);

    try {
      const respuesta = await accionCancelarReserva(detalleBoleto.id);
      if (respuesta.ok) {
        setIdsCancelados((previos) => new Set(previos).add(respuesta.boletoId));
        setDetalleBoleto(null);
        setConfirmandoCancelacion(false);
        setCancelacionExitosa(respuesta);
      } else {
        setErrorCancelacion(respuesta.mensaje);
        setConfirmandoCancelacion(false);
      }
    } catch {
      setErrorCancelacion(MENSAJE_ERROR_CANCELACION);
      setConfirmandoCancelacion(false);
    } finally {
      cancelandoRef.current = false;
      setCancelando(false);
    }
  }

  const boletosVisibles = boletos.filter(
    (boleto) => !idsCancelados.has(boleto.id),
  );
  const evaluacionCancelacion = detalleBoleto
    ? evaluarCancelacionVisitaGuiada(
        {
          tourId: detalleBoleto.tourId,
          visitDate: detalleBoleto.visitDate,
        },
        fechaHoyMuseo(),
      )
    : null;
  const puedeCancelarDetalle =
    Boolean(detalleBoleto) &&
    Boolean(accionCancelarReserva) &&
    Boolean(evaluacionCancelacion?.cancelable);

  return (
    <div className="flex flex-col gap-6">
      <form
        role="search"
        aria-label="Filtrar boletos"
        method="get"
        action="/admin/reservas"
        className="grid gap-4 rounded-xl border bg-card p-4 text-card-foreground sm:grid-cols-2 xl:grid-cols-3 print:hidden"
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="filtro-boleto-id">ID del boleto</Label>
          <Input
            id="filtro-boleto-id"
            name="id"
            type="search"
            inputMode="numeric"
            defaultValue={filtros.id !== undefined ? String(filtros.id) : ""}
            placeholder="Ej.: 12"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="filtro-boleto-nombre">Nombre del visitante</Label>
          <Input
            id="filtro-boleto-nombre"
            name="nombre"
            type="search"
            defaultValue={filtros.nombre ?? ""}
            placeholder="Ej.: Ana Pérez"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="filtro-boleto-exposicion">Exposición</Label>
          <select
            id="filtro-boleto-exposicion"
            name="exposicion"
            defaultValue={
              filtros.exhibitionId !== undefined
                ? String(filtros.exhibitionId)
                : ""
            }
            className={ESTILO_SELECT}
          >
            <option value="">Todas</option>
            {exposiciones.map((exposicion) => (
              <option key={exposicion.id} value={String(exposicion.id)}>
                {exposicion.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="filtro-boleto-fecha">Fecha de visita</Label>
          <Input
            id="filtro-boleto-fecha"
            name="fecha"
            type="date"
            defaultValue={filtros.visitDate ?? ""}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="filtro-boleto-tipo">Tipo de entrada</Label>
          <select
            id="filtro-boleto-tipo"
            name="tipo"
            defaultValue={
              filtros.ticketTypeId !== undefined
                ? String(filtros.ticketTypeId)
                : ""
            }
            className={ESTILO_SELECT}
          >
            <option value="">Todos</option>
            {tiposEntrada.map((tipo) => (
              <option key={tipo.id} value={String(tipo.id)}>
                {tipo.tag}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <Button type="submit" className="w-full sm:w-auto">
            <SearchIcon data-icon="inline-start" aria-hidden="true" />
            Filtrar
          </Button>
          {hayFiltros && (
            <Link
              href="/admin/reservas"
              className={buttonVariants({ variant: "ghost" })}
            >
              Limpiar filtros
            </Link>
          )}
        </div>
      </form>

      {cancelacionExitosa && (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-xl border border-success/30 bg-success/5 p-4 print:hidden"
        >
          <div className="flex items-center gap-2">
            <CircleCheck aria-hidden="true" className="size-5 text-success" />
            <h2 className="font-heading text-xl font-semibold">
              Reserva #{cancelacionExitosa.boletoId} cancelada
            </h2>
          </div>
          <p className="text-sm leading-6 text-muted-foreground">
            La reserva se eliminó del listado, el cupo de la visita guiada
            quedó liberado y ya no figura como activa para el guía.
          </p>
          <p className="text-sm leading-6 text-muted-foreground">
            Reembolso simulado:{" "}
            <span className="font-medium text-foreground">
              {formatearPrecio(cancelacionExitosa.reembolso.monto)}
            </span>{" "}
            · Transacción simulada{" "}
            <span className="break-all font-mono text-xs">
              {cancelacionExitosa.reembolso.idTransaccion}
            </span>
          </p>
        </div>
      )}

      {errorDetalle && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive print:hidden"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{errorDetalle}</span>
        </div>
      )}

      <section
        aria-labelledby="listado-boletos"
        className={
          detalleBoleto
            ? "flex flex-col gap-3 print:hidden"
            : "flex flex-col gap-3"
        }
      >
        <div className="flex flex-col gap-1">
          <h2 id="listado-boletos" className="font-heading text-xl font-medium">
            Boletos
          </h2>
          <p className="text-sm text-muted-foreground">
            {boletosVisibles.length === 0
              ? "Sin boletos"
              : `${boletosVisibles.length} ${
                  boletosVisibles.length === 1
                    ? "boleto encontrado"
                    : "boletos encontrados"
                }`}
          </p>
        </div>

        {boletosVisibles.length === 0 ? (
          hayFiltros ? (
            <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed bg-card p-6 text-card-foreground">
              <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
                <SearchX aria-hidden="true" className="size-5" />
              </span>
              <h3 className="font-heading text-2xl font-semibold">
                No encontramos boletos con estos filtros
              </h3>
              <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
                Prueba con otro criterio de búsqueda o limpia los filtros para
                ver todos los boletos registrados.
              </p>
              <Link
                href="/admin/reservas"
                className={buttonVariants({ variant: "outline" })}
              >
                Limpiar filtros
              </Link>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed bg-card p-6 text-card-foreground">
              <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
                <Ticket aria-hidden="true" className="size-5" />
              </span>
              <h3 className="font-heading text-2xl font-semibold">
                Aún no hay boletos registrados
              </h3>
              <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
                Cuando se compren entradas o se reserven visitas guiadas, los
                boletos aparecerán aquí para su consulta.
              </p>
            </div>
          )
        ) : (
          <Card className="py-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">
                  Boletos encontrados ordenados por fecha de visita descendente
                  e ID
                </caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      ID
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Visitante
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Exposición
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Tipo de entrada
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Fecha de visita
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Precio final
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Visita guiada
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      <span className="sr-only">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {boletosVisibles.map((boleto) => (
                    <tr key={boleto.id} className="border-b last:border-b-0">
                      <th
                        scope="row"
                        className="px-4 py-2.5 text-left font-medium tabular-nums"
                      >
                        #{boleto.id}
                      </th>
                      <td className="px-4 py-2.5">
                        {boleto.names} {boleto.surnames}
                      </td>
                      <td className="px-4 py-2.5">{boleto.exhibition.title}</td>
                      <td className="px-4 py-2.5">{boleto.ticketType.tag}</td>
                      <td className="px-4 py-2.5">
                        {formatearFecha(boleto.visitDate)}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums">
                        {formatearPrecio(boleto.finalPrice)}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge
                          variant={
                            boleto.incluyeVisitaGuiada ? "secondary" : "outline"
                          }
                        >
                          {boleto.incluyeVisitaGuiada ? "Sí" : "No"}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          aria-label={`Ver detalle del boleto ${boleto.id}`}
                          disabled={cargandoId !== null}
                          onClick={() => verDetalle(boleto.id)}
                        >
                          {cargandoId === boleto.id
                            ? "Cargando…"
                            : "Ver detalle"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </section>

      {detalleBoleto && (
        <section
          ref={detalleRef}
          tabIndex={-1}
          aria-labelledby="detalle-boleto-titulo"
          className="flex flex-col gap-3 outline-none"
        >
          <h2
            id="detalle-boleto-titulo"
            className="font-heading text-xl font-medium"
          >
            Detalle del boleto
          </h2>
          <DetalleBoleto boleto={detalleBoleto}>
            {puedeCancelarDetalle && (
              <Button
                type="button"
                variant="destructive"
                disabled={cancelando}
                onClick={() => {
                  setConfirmandoCancelacion(true);
                  setErrorCancelacion(null);
                }}
              >
                Cancelar reserva
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              disabled={cancelando}
              onClick={cerrarDetalle}
            >
              Cerrar detalle
            </Button>
          </DetalleBoleto>

          {evaluacionCancelacion && !evaluacionCancelacion.cancelable && (
            <p className="text-sm leading-6 text-muted-foreground">
              {evaluacionCancelacion.mensaje}
            </p>
          )}

          {errorCancelacion && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive print:hidden"
            >
              <CircleAlert
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <span>{errorCancelacion}</span>
            </div>
          )}

          {puedeCancelarDetalle && confirmandoCancelacion && (
            <div
              role="group"
              aria-labelledby="confirmar-cancelacion-reserva-admin"
              className="flex flex-col gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 print:hidden"
            >
              <h3
                id="confirmar-cancelacion-reserva-admin"
                className="font-heading text-xl font-semibold"
              >
                ¿Cancelar esta reserva de visita guiada?
              </h3>
              <p className="text-sm leading-6 text-muted-foreground">
                Al cancelar se eliminará la reserva #{detalleBoleto.id}, se
                liberará el cupo de la visita guiada y se solicitará un
                reembolso simulado de{" "}
                {formatearPrecio(detalleBoleto.finalPrice)}. Esta acción no se
                puede deshacer.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  disabled={cancelando}
                  onClick={cancelarReserva}
                >
                  {cancelando ? "Cancelando…" : "Confirmar cancelación"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={cancelando}
                  autoFocus
                  onClick={() => setConfirmandoCancelacion(false)}
                >
                  Mantener reserva
                </Button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export { GestionReservas };
