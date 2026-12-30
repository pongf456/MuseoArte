"use server";

import { ErrorAutorizacion, requerirRol } from "@/modules/identidad";
import {
  MENSAJE_BOLETO_INVALIDO,
  esquemaValidarBoleto,
  validarBoleto,
} from "@/modules/ventas";
import type { ResultadoValidarBoletoUI } from "@/components/admin/validar/tipos";

// La acción es alcanzable por POST directo: revalidar el rol en cada invocación.
export async function validarBoletoAction(
  datos: unknown,
): Promise<ResultadoValidarBoletoUI> {
  try {
    await requerirRol("operator");
  } catch (error) {
    if (error instanceof ErrorAutorizacion) {
      return {
        estado: "rechazada",
        codigo: "sin_permiso",
        motivo:
          error.motivo === "sin_sesion"
            ? "Inicia sesión para validar boletos."
            : "No tienes permiso para validar boletos.",
      };
    }
    throw error;
  }

  const parseo = esquemaValidarBoleto.safeParse(datos);
  if (!parseo.success) {
    return { estado: "invalido", mensaje: MENSAJE_BOLETO_INVALIDO };
  }

  try {
    const resultado = await validarBoleto(parseo.data);
    if (resultado.estado === "invalido") {
      return { estado: "invalido", mensaje: MENSAJE_BOLETO_INVALIDO };
    }
    return { estado: "valido", boleto: resultado.boleto };
  } catch (error) {
    console.error("Error al validar el boleto", error);
    return {
      estado: "error",
      motivo:
        "No pudimos validar el boleto en este momento. Inténtalo de nuevo.",
    };
  }
}
