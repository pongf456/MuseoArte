import { tickets } from "@/database/schema";
import { and, count, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import { esFechaISOValida, esIdPositivo } from "../domain/compra-entrada";
import { ErrorCupoInsuficiente } from "../domain/reserva-visita-guiada";
import type { Boleto, NuevoBoleto } from "../domain/compra-entrada";
import type { Boletos } from "../ports/out/boletos";
import type { BoletosCancelacion } from "../ports/out/boletos-cancelacion";
import type {
  BoletosVisitaGuiada,
  CupoTourReserva,
} from "../ports/out/boletos-visita-guiada";
import { obtenerDb } from "./cliente-drizzle";

export type FilaBoleto = {
  id: number;
  exhibitionId: number;
  ticketTypeId: number;
  tourId: number | null;
  names: string;
  surnames: string;
  unitPrice: string;
  finalPrice: string;
  purchasedAt: Date;
  visitDate: string;
};

export function aBoleto(fila: FilaBoleto): Boleto {
  return {
    id: fila.id,
    exhibitionId: fila.exhibitionId,
    ticketTypeId: fila.ticketTypeId,
    tourId: fila.tourId,
    names: fila.names,
    surnames: fila.surnames,
    unitPrice: Number(fila.unitPrice),
    finalPrice: Number(fila.finalPrice),
    purchasedAt: fila.purchasedAt,
    visitDate: fila.visitDate,
  };
}

function claveFechaParaBloqueo(visitDate: string): number {
  if (!esFechaISOValida(visitDate)) {
    throw new Error("Fecha de visita inválida para bloquear el cupo del tour");
  }
  return Number(visitDate.replaceAll("-", ""));
}

export class RepositorioBoletosDrizzle
  implements Boletos, BoletosVisitaGuiada, BoletosCancelacion
{
  async reclamarPorId(id: number, hoy: string): Promise<boolean> {
    if (!esIdPositivo(id) || !esFechaISOValida(hoy)) return false;

    const eliminados = await obtenerDb()
      .delete(tickets)
      .where(
        and(
          eq(tickets.id, id),
          isNotNull(tickets.tourId),
          gte(tickets.visitDate, hoy),
        ),
      )
      .returning({ id: tickets.id });

    return eliminados.length > 0;
  }

  async guardarVarios(boletos: NuevoBoleto[]): Promise<Boleto[]> {
    if (boletos.length === 0) return [];

    const db = obtenerDb();
    return db.transaction(async (tx) => {
      const filas = await tx
        .insert(tickets)
        .values(
          boletos.map((boleto) => ({
            exhibitionId: boleto.exhibitionId,
            ticketTypeId: boleto.ticketTypeId,
            tourId: boleto.tourId,
            names: boleto.names,
            surnames: boleto.surnames,
            unitPrice: boleto.unitPrice.toFixed(2),
            finalPrice: boleto.finalPrice.toFixed(2),
            purchasedAt: boleto.purchasedAt,
            visitDate: boleto.visitDate,
          })),
        )
        .returning({
          id: tickets.id,
          exhibitionId: tickets.exhibitionId,
          ticketTypeId: tickets.ticketTypeId,
          tourId: tickets.tourId,
          names: tickets.names,
          surnames: tickets.surnames,
          unitPrice: tickets.unitPrice,
          finalPrice: tickets.finalPrice,
          purchasedAt: tickets.purchasedAt,
          visitDate: tickets.visitDate,
        });

      return filas.map(aBoleto);
    });
  }

  async contarOcupadosPorTour(
    tourIds: number[],
    visitDate: string,
  ): Promise<Record<number, number>> {
    if (tourIds.length === 0 || !esFechaISOValida(visitDate)) return {};

    const filas = await obtenerDb()
      .select({ tourId: tickets.tourId, total: count() })
      .from(tickets)
      .where(
        and(
          inArray(tickets.tourId, tourIds),
          eq(tickets.visitDate, visitDate),
        ),
      )
      .groupBy(tickets.tourId);

    const ocupacion: Record<number, number> = {};
    for (const fila of filas) {
      if (fila.tourId !== null) {
        ocupacion[fila.tourId] = Number(fila.total);
      }
    }
    return ocupacion;
  }

  /**
   * Reserva atómica: bloquea el tour+fecha con advisory lock transaccional,
   * recuenta boletos ocupados por `(tour_id, visit_date)` e inserta todos o ninguno.
   */
  async guardarVariosConCupo(
    boletos: NuevoBoleto[],
    cupo: CupoTourReserva,
  ): Promise<Boleto[]> {
    if (boletos.length === 0) return [];

    const claveFecha = claveFechaParaBloqueo(cupo.visitDate);
    const db = obtenerDb();
    return db.transaction(async (tx) => {
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(${cupo.tourId}::int, ${claveFecha}::int)`,
      );

      const [fila] = await tx
        .select({ total: count() })
        .from(tickets)
        .where(
          and(
            eq(tickets.tourId, cupo.tourId),
            eq(tickets.visitDate, cupo.visitDate),
          ),
        );

      const ocupados = Number(fila?.total ?? 0);
      const disponible = Math.max(0, cupo.maxCapacity - ocupados);
      if (
        cupo.maxCapacity <= 0 ||
        ocupados + boletos.length > cupo.maxCapacity
      ) {
        throw new ErrorCupoInsuficiente(disponible);
      }

      const filas = await tx
        .insert(tickets)
        .values(
          boletos.map((boleto) => ({
            exhibitionId: boleto.exhibitionId,
            ticketTypeId: boleto.ticketTypeId,
            tourId: cupo.tourId,
            names: boleto.names,
            surnames: boleto.surnames,
            unitPrice: boleto.unitPrice.toFixed(2),
            finalPrice: boleto.finalPrice.toFixed(2),
            purchasedAt: boleto.purchasedAt,
            visitDate: boleto.visitDate,
          })),
        )
        .returning({
          id: tickets.id,
          exhibitionId: tickets.exhibitionId,
          ticketTypeId: tickets.ticketTypeId,
          tourId: tickets.tourId,
          names: tickets.names,
          surnames: tickets.surnames,
          unitPrice: tickets.unitPrice,
          finalPrice: tickets.finalPrice,
          purchasedAt: tickets.purchasedAt,
          visitDate: tickets.visitDate,
        });

      return filas.map(aBoleto);
    });
  }
}
