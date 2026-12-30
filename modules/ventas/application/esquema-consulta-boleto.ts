import { z } from "zod";
import { LONGITUD_MAXIMA_NOMBRE } from "../domain/compra-entrada";

// Validación de frontera de la consulta pública de un boleto (UI-P07).
export const esquemaConsultaBoletoVisitante = z.discriminatedUnion("modo", [
  z.object({
    modo: z.literal("datos"),
    boletoId: z.number().int().positive(),
    names: z.string().trim().min(1).max(LONGITUD_MAXIMA_NOMBRE),
    surnames: z.string().trim().min(1).max(LONGITUD_MAXIMA_NOMBRE),
  }),
  z.object({
    modo: z.literal("serial"),
    serial: z.string().trim().min(1),
  }),
]);

// Validación de frontera para el detalle de boleto consultado por el operador (UI-A04).
export const esquemaConsultaDetalleBoleto = z.object({
  boletoId: z.number().int().positive(),
});
