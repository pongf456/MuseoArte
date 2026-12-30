// Metadatos del boleto que se firman en el serial. Claves alineadas a la tabla `tickets`.
export interface MetadatosBoleto {
  id: number;
  names: string;
  surnames: string;
  exhibition_id: number;
  ticket_type_id: number;
  /** Fecha de visita en formato `YYYY-MM-DD` (sin zona horaria). */
  visit_date: string;
  /** Instante de compra; se normaliza a ISO 8601 UTC al serializar. */
  purchased_at: Date | string;
  tour_id: number | null;
}

const PATRON_FECHA_VISITA = /^\d{4}-\d{2}-\d{2}$/;

// Normaliza el instante de compra a ISO 8601 UTC para evitar ambigüedad de zona horaria.
function normalizarFechaCompra(valor: Date | string): string {
  const fecha = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(fecha.getTime())) {
    throw new Error("purchased_at inválido: se espera una fecha válida");
  }
  return fecha.toISOString();
}

/**
 * Representación canónica determinista de los metadatos firmados.
 * Formato: JSON de un objeto con claves en orden fijo:
 * id, names, surnames, exhibition_id, ticket_type_id, tour_id, visit_date, purchased_at.
 * `visit_date` se conserva como `YYYY-MM-DD`; `purchased_at` se normaliza a ISO 8601 UTC.
 */
export function serializarMetadatosBoleto(metadatos: MetadatosBoleto): string {
  if (!Number.isSafeInteger(metadatos.id)) {
    throw new Error("id inválido: se espera un entero seguro");
  }

  const fechaVisita = metadatos.visit_date.trim();
  if (!PATRON_FECHA_VISITA.test(fechaVisita)) {
    throw new Error("visit_date inválido: se espera formato YYYY-MM-DD");
  }

  return JSON.stringify({
    id: metadatos.id,
    names: metadatos.names,
    surnames: metadatos.surnames,
    exhibition_id: metadatos.exhibition_id,
    ticket_type_id: metadatos.ticket_type_id,
    tour_id: metadatos.tour_id,
    visit_date: fechaVisita,
    purchased_at: normalizarFechaCompra(metadatos.purchased_at),
  });
}

export const PREFIJO_SERIAL_BOLETO = "MA";

const PATRON_SERIAL_BOLETO = /^MA-([1-9]\d*)-([A-Za-z0-9_-]+)$/;

export interface PartesSerialBoleto {
  id: number;
  firma: string;
}

export function construirSerialBoleto(id: number, firma: string): string {
  return `${PREFIJO_SERIAL_BOLETO}-${id}-${firma}`;
}

export function parsearSerialBoleto(serial: string): PartesSerialBoleto | null {
  const coincidencia = PATRON_SERIAL_BOLETO.exec(serial);
  if (!coincidencia) return null;

  const id = Number(coincidencia[1]);
  if (!Number.isSafeInteger(id)) return null;

  return { id, firma: coincidencia[2] };
}
