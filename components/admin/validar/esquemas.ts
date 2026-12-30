import { z } from "zod";
import { LONGITUD_MAXIMA_NOMBRE } from "@/modules/ventas/domain";

const PATRON_ID = /^[1-9]\d*$/;

export const esquemaValidacionManual = z.object({
  boletoId: z
    .string()
    .trim()
    .min(1, "Ingresa el ID del boleto.")
    .regex(
      PATRON_ID,
      "Ingresa un ID de boleto válido (número entero positivo).",
    )
    .refine(
      (valor) => Number.isSafeInteger(Number(valor)),
      "Ingresa un ID de boleto válido (número entero positivo).",
    ),
  names: z
    .string()
    .trim()
    .min(1, "Ingresa los nombres del visitante.")
    .max(
      LONGITUD_MAXIMA_NOMBRE,
      `Los nombres no pueden superar los ${LONGITUD_MAXIMA_NOMBRE} caracteres.`,
    ),
  surnames: z
    .string()
    .trim()
    .min(1, "Ingresa los apellidos del visitante.")
    .max(
      LONGITUD_MAXIMA_NOMBRE,
      `Los apellidos no pueden superar los ${LONGITUD_MAXIMA_NOMBRE} caracteres.`,
    ),
});

export type DatosValidacionManual = z.infer<typeof esquemaValidacionManual>;
