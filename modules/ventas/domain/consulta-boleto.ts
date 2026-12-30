// Reglas de consulta de boletos: acreditación del visitante, serial y filtros del operador.
import type { MetadatosBoleto } from "./boleto";
import {
  esFechaISOValida,
  esIdPositivo,
  normalizarVisitante,
  validarVisitante,
  type Boleto,
  type VisitanteEntrada,
} from "./compra-entrada";

export const MENSAJE_BOLETO_NO_ENCONTRADO =
  "No encontramos un boleto que coincida con los datos ingresados. Verifica la información e inténtalo de nuevo.";

export const MENSAJE_BOLETO_INVALIDO = "Boleto inválido";

/** Normaliza nombres/apellidos: recorta, colapsa espacios internos y usa minúsculas. */
export function normalizarTextoNombre(valor: string): string {
  return valor.trim().replace(/\s+/g, " ").toLocaleLowerCase("es");
}

/** Compara nombres y apellidos del visitante contra los guardados en el boleto. */
export function coincidenNombresVisitante(
  boleto: Pick<Boleto, "names" | "surnames">,
  visitante: VisitanteEntrada,
): boolean {
  if (!boleto || !visitante) return false;
  if (
    typeof visitante.names !== "string" ||
    typeof visitante.surnames !== "string"
  ) {
    return false;
  }
  return (
    normalizarTextoNombre(boleto.names) ===
      normalizarTextoNombre(visitante.names) &&
    normalizarTextoNombre(boleto.surnames) ===
      normalizarTextoNombre(visitante.surnames)
  );
}

export function esConsultaVisitanteValida(
  boletoId: number,
  visitante: VisitanteEntrada,
): boolean {
  return esIdPositivo(boletoId) && validarVisitante(visitante);
}

export function normalizarDatosConsultaVisitante(
  visitante: VisitanteEntrada,
): VisitanteEntrada {
  return normalizarVisitante(visitante);
}

/** Metadatos que se firman en el serial a partir de un boleto persistido. */
export function aMetadatosBoleto(boleto: Boleto): MetadatosBoleto {
  return {
    id: boleto.id,
    names: boleto.names,
    surnames: boleto.surnames,
    exhibition_id: boleto.exhibitionId,
    ticket_type_id: boleto.ticketTypeId,
    tour_id: boleto.tourId,
    visit_date: boleto.visitDate,
    purchased_at: boleto.purchasedAt,
  };
}

// --- Filtros del operador ---

export interface FiltrosBoletosOperador {
  id?: number;
  nombre?: string;
  exhibitionId?: number;
  visitDate?: string;
  ticketTypeId?: number;
}

/** Entrada cruda de filtros (por ejemplo desde `searchParams`). */
export interface FiltrosBoletosOperadorEntrada {
  id?: unknown;
  nombre?: unknown;
  exposicion?: unknown;
  fecha?: unknown;
  tipo?: unknown;
}

function parsearEnteroPositivo(valor: unknown): number | undefined {
  if (typeof valor === "number") {
    return esIdPositivo(valor) ? valor : undefined;
  }
  if (typeof valor === "string") {
    const texto = valor.trim();
    if (!/^[1-9]\d*$/.test(texto)) return undefined;
    const numero = Number(texto);
    return esIdPositivo(numero) ? numero : undefined;
  }
  return undefined;
}

/**
 * Normaliza filtros del operador: recorta el nombre, valida id/exposición/tipo
 * como enteros positivos y la fecha como fecha ISO real; ignora valores inválidos.
 */
export function normalizarFiltrosBoletosOperador(
  entrada: FiltrosBoletosOperadorEntrada = {},
): FiltrosBoletosOperador {
  const filtros: FiltrosBoletosOperador = {};
  const id = parsearEnteroPositivo(entrada.id);
  if (id !== undefined) filtros.id = id;

  if (typeof entrada.nombre === "string") {
    const nombre = entrada.nombre.trim();
    if (nombre.length > 0) filtros.nombre = nombre;
  }

  const exhibitionId = parsearEnteroPositivo(entrada.exposicion);
  if (exhibitionId !== undefined) filtros.exhibitionId = exhibitionId;

  if (typeof entrada.fecha === "string") {
    const fecha = entrada.fecha.trim();
    if (esFechaISOValida(fecha)) filtros.visitDate = fecha;
  }

  const ticketTypeId = parsearEnteroPositivo(entrada.tipo);
  if (ticketTypeId !== undefined) filtros.ticketTypeId = ticketTypeId;

  return filtros;
}

export function hayFiltrosBoletosOperador(
  filtros: FiltrosBoletosOperador,
): boolean {
  return (
    filtros.id !== undefined ||
    filtros.nombre !== undefined ||
    filtros.exhibitionId !== undefined ||
    filtros.visitDate !== undefined ||
    filtros.ticketTypeId !== undefined
  );
}

/** Ordena boletos por fecha de visita descendente y, a igualdad, id descendente. */
export function compararBoletosOperador(
  a: Pick<Boleto, "id" | "visitDate">,
  b: Pick<Boleto, "id" | "visitDate">,
): number {
  if (a.visitDate !== b.visitDate) return a.visitDate < b.visitDate ? 1 : -1;
  return b.id - a.id;
}
