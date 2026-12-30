import { z } from "zod";
import { CANTIDAD_MAXIMA_ENTRADAS } from "../domain/compra-entrada";

export const esquemaComandoReservaVisitaGuiada = z.object({
  exhibitionId: z.number().int().positive(),
  ticketTypeId: z.number().int().positive(),
  tourId: z.number().int().positive(),
  languageId: z.number().int().positive(),
  visitDate: z.string(),
  visitantes: z
    .array(
      z.object({
        names: z.string(),
        surnames: z.string(),
      }),
    )
    .min(1)
    .max(CANTIDAD_MAXIMA_ENTRADAS),
  resultadoPagoForzado: z.enum(["aprobado", "rechazado"]).optional(),
});

export const esquemaConsultaToursVisitaGuiada = z.object({
  visitDate: z.string(),
  languageId: z.number().int().positive(),
});
