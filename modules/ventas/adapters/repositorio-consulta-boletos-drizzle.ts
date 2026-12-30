import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { tickets } from "@/database/schema";
import type { Boleto } from "../domain/compra-entrada";
import type { FiltrosBoletosOperador } from "../domain/consulta-boleto";
import type { BoletosConsulta } from "../ports/out/boletos-consulta";
import { obtenerDb } from "./cliente-drizzle";
import { aBoleto, type FilaBoleto } from "./repositorio-boletos-drizzle";

const columnas = {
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
};

function escaparPatronIlike(texto: string): string {
  return texto.replace(/[\\%_]/g, "\\$&");
}

export class RepositorioConsultaBoletosDrizzle implements BoletosConsulta {
  async obtenerPorId(id: number): Promise<Boleto | null> {
    const [fila] = await obtenerDb()
      .select(columnas)
      .from(tickets)
      .where(eq(tickets.id, id))
      .limit(1);

    return fila ? aBoleto(fila as FilaBoleto) : null;
  }

  async buscar(filtros: FiltrosBoletosOperador): Promise<Boleto[]> {
    const condiciones: SQL[] = [];
    if (filtros.id !== undefined) {
      condiciones.push(eq(tickets.id, filtros.id));
    }
    if (filtros.nombre !== undefined) {
      const patron = `%${escaparPatronIlike(filtros.nombre)}%`;
      const porNombreCompleto = sql`(${tickets.names} || ' ' || ${tickets.surnames}) ILIKE ${patron}`;
      const condicionNombre = or(
        ilike(tickets.names, patron),
        ilike(tickets.surnames, patron),
        porNombreCompleto,
      );
      if (condicionNombre) condiciones.push(condicionNombre);
    }
    if (filtros.exhibitionId !== undefined) {
      condiciones.push(eq(tickets.exhibitionId, filtros.exhibitionId));
    }
    if (filtros.visitDate !== undefined) {
      condiciones.push(eq(tickets.visitDate, filtros.visitDate));
    }
    if (filtros.ticketTypeId !== undefined) {
      condiciones.push(eq(tickets.ticketTypeId, filtros.ticketTypeId));
    }

    const filas = await obtenerDb()
      .select(columnas)
      .from(tickets)
      .where(and(...condiciones))
      .orderBy(desc(tickets.visitDate), desc(tickets.id));

    return filas.map((fila) => aBoleto(fila as FilaBoleto));
  }
}
