import { asc, eq } from "drizzle-orm";
import { ticketTypes } from "@/database/schema";
import {
  validarTipoEntrada,
  type TipoEntrada,
} from "../domain/precio-entrada";
import type { TiposEntrada } from "../ports/out/tipos-entrada";
import { obtenerDb } from "./cliente-drizzle";

function aTipoEntrada(fila: {
  id: number;
  tag: string;
  discountPercentage: string;
}): TipoEntrada {
  const tipo: TipoEntrada = {
    id: fila.id,
    tag: fila.tag,
    discountPercentage: Number(fila.discountPercentage),
  };
  validarTipoEntrada(tipo);
  return tipo;
}

export class RepositorioTiposEntradaDrizzle implements TiposEntrada {
  async listar(): Promise<TipoEntrada[]> {
    const filas = await obtenerDb()
      .select({
        id: ticketTypes.id,
        tag: ticketTypes.tag,
        discountPercentage: ticketTypes.discountPercentage,
      })
      .from(ticketTypes)
      .orderBy(asc(ticketTypes.id));

    return filas.map(aTipoEntrada);
  }

  async obtenerPorId(id: number): Promise<TipoEntrada | null> {
    const [fila] = await obtenerDb()
      .select({
        id: ticketTypes.id,
        tag: ticketTypes.tag,
        discountPercentage: ticketTypes.discountPercentage,
      })
      .from(ticketTypes)
      .where(eq(ticketTypes.id, id))
      .limit(1);

    return fila ? aTipoEntrada(fila) : null;
  }
}
