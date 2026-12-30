import { z } from "zod";
import { formatearFecha } from "@/lib/portal/formato";
import {
  CANTIDAD_MAXIMA_ENTRADAS,
  LONGITUD_MAXIMA_NOMBRE,
  esExposicionVendible,
  esFechaISOValida,
  type ExposicionVenta,
  type TipoEntrada,
} from "@/modules/ventas/domain";

const MENSAJE_EXPOSICION = "Selecciona una exposición disponible.";
const MENSAJE_FECHA = "Selecciona una fecha de visita válida.";

export type DatosExposicionFecha = {
  exhibitionId: string;
  visitDate: string;
};

export type DatosTipoCantidad = {
  ticketTypeId: string;
  cantidad: string;
};

export type VisitanteFormulario = {
  names: string;
  surnames: string;
};

export type DatosVisitantes = {
  visitantes: VisitanteFormulario[];
};

export type DatosPagoTaquilla = {
  resultadoPagoForzado: "aprobado" | "rechazado";
};

export function crearEsquemaExposicionFecha(exposiciones: ExposicionVenta[]) {
  return z
    .object({
      exhibitionId: z.string().min(1, MENSAJE_EXPOSICION),
      visitDate: z.string().min(1, MENSAJE_FECHA),
    })
    .superRefine((datos, ctx) => {
      const id = Number(datos.exhibitionId);
      const exposicion = exposiciones.find((item) => item.id === id);
      if (!Number.isSafeInteger(id) || id <= 0 || !exposicion) {
        ctx.addIssue({
          code: "custom",
          path: ["exhibitionId"],
          message: MENSAJE_EXPOSICION,
        });
      }

      if (!esFechaISOValida(datos.visitDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["visitDate"],
          message: MENSAJE_FECHA,
        });
        return;
      }

      if (exposicion && !esExposicionVendible(exposicion, datos.visitDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["visitDate"],
          message:
            exposicion.type === "temporary" &&
            exposicion.startDate &&
            exposicion.endDate
              ? `La exposición solo está disponible entre ${formatearFecha(exposicion.startDate)} y ${formatearFecha(exposicion.endDate)}.`
              : "La exposición no está disponible para la fecha elegida.",
        });
      }
    });
}

export function crearEsquemaTipoCantidad(tiposEntrada: TipoEntrada[]) {
  return z.object({
    ticketTypeId: z
      .string()
      .min(1, "Selecciona un tipo de entrada.")
      .refine(
        (valor) => tiposEntrada.some((tipo) => String(tipo.id) === valor),
        "Selecciona un tipo de entrada.",
      ),
    cantidad: z.string().refine((valor) => {
      const numero = Number(valor);
      return (
        Number.isInteger(numero) &&
        numero >= 1 &&
        numero <= CANTIDAD_MAXIMA_ENTRADAS
      );
    }, `Ingresa una cantidad entre 1 y ${CANTIDAD_MAXIMA_ENTRADAS}.`),
  });
}

const esquemaVisitante = z.object({
  names: z
    .string()
    .trim()
    .min(1, "Ingresa los nombres del visitante.")
    .max(
      LONGITUD_MAXIMA_NOMBRE,
      `Máximo ${LONGITUD_MAXIMA_NOMBRE} caracteres.`,
    ),
  surnames: z
    .string()
    .trim()
    .min(1, "Ingresa los apellidos del visitante.")
    .max(
      LONGITUD_MAXIMA_NOMBRE,
      `Máximo ${LONGITUD_MAXIMA_NOMBRE} caracteres.`,
    ),
});

export function crearEsquemaVisitantes(cantidad: number) {
  return z.object({
    visitantes: z
      .array(esquemaVisitante)
      .length(cantidad, "La cantidad de visitantes no coincide."),
  });
}

export const esquemaPagoTaquilla = z.object({
  resultadoPagoForzado: z.enum(["aprobado", "rechazado"]),
});
