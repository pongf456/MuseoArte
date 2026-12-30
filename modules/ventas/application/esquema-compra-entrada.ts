import { z } from "zod";
import { CANTIDAD_MAXIMA_ENTRADAS } from "../domain/compra-entrada";

// Validación de frontera para el comando que llega desde la UI/Server Action.
export const esquemaComandoCompraEntrada = z.object({
  exhibitionId: z.number().int().positive(),
  ticketTypeId: z.number().int().positive(),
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
