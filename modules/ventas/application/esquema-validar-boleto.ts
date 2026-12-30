import { z } from "zod";
import { LONGITUD_MAXIMA_NOMBRE } from "../domain/compra-entrada";

// Validación de frontera de la validación de boleto (UI-A08).
// El serial no restringe formato aquí: un serial ilegible debe resolverse como inválido genérico.
export const esquemaValidarBoleto = z.discriminatedUnion("modo", [
  z.object({
    modo: z.literal("serial"),
    serial: z.string().trim(),
  }),
  z.object({
    modo: z.literal("datos"),
    boletoId: z.number().int().positive(),
    names: z.string().trim().min(1).max(LONGITUD_MAXIMA_NOMBRE),
    surnames: z.string().trim().min(1).max(LONGITUD_MAXIMA_NOMBRE),
  }),
]);
