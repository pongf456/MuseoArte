import { z } from "zod";
import {
  CANTIDAD_MAXIMA_ENTRADAS,
  validarCantidadReserva,
  type TipoEntrada,
} from "@/modules/ventas/domain";
import { crearEsquemaTipoCantidad } from "./esquemas";
import type {
  IdiomaVisitaUI,
  TourDisponibleTaquillaUI,
} from "./tipos-visita-guiada";

export type DatosIdiomaTourVisita = {
  languageId: string;
  tourId: string;
};

export type DatosTipoCantidadVisita = {
  ticketTypeId: string;
  cantidad: string;
};

export function crearEsquemaIdiomaTourVisita(
  idiomas: IdiomaVisitaUI[],
  tours: TourDisponibleTaquillaUI[],
) {
  return z.object({
    languageId: z
      .string()
      .min(1, "Selecciona un idioma para la visita.")
      .refine(
        (valor) => idiomas.some((idioma) => String(idioma.id) === valor),
        "Selecciona un idioma para la visita.",
      ),
    tourId: z
      .string()
      .min(1, "Selecciona un tour disponible.")
      .refine(
        (valor) => tours.some((tour) => String(tour.id) === valor),
        "Selecciona un tour disponible.",
      ),
  });
}

export function crearEsquemaTipoCantidadVisita(
  tiposEntrada: TipoEntrada[],
  cupoRestante: number,
) {
  return crearEsquemaTipoCantidad(tiposEntrada).superRefine((datos, ctx) => {
    const cantidad = Number(datos.cantidad);
    if (
      !Number.isInteger(cantidad) ||
      cantidad < 1 ||
      cantidad > CANTIDAD_MAXIMA_ENTRADAS
    ) {
      return;
    }
    const errorCupo = validarCantidadReserva(cantidad, cupoRestante);
    if (errorCupo) {
      ctx.addIssue({
        code: "custom",
        path: ["cantidad"],
        message: errorCupo,
      });
    }
  });
}
