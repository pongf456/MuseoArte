"use server";

import { ErrorAutorizacion, requerirRol } from "@/modules/identidad";
import {
  MENSAJE_ERROR_CANCELACION,
  MENSAJE_RESERVA_NO_ENCONTRADA_OPERADOR,
  cancelarReservaOperador,
  consultarDetalleBoletoOperador,
  esquemaConsultaDetalleBoleto,
  generarQrDataUrlSerial,
} from "@/modules/ventas";
import type {
  ResultadoCancelarReservaOperadorUI,
  ResultadoDetalleBoletoOperadorUI,
} from "@/components/admin/reservas/tipos";

// La acción es alcanzable por POST directo: revalidar el rol en cada invocación.
async function comprobarOperador(
  accion: "consultar" | "cancelar" = "consultar",
): Promise<
  | { ok: false; codigo: "sin_permiso"; mensaje: string }
  | null
> {
  try {
    await requerirRol("operator");
    return null;
  } catch (error) {
    if (error instanceof ErrorAutorizacion) {
      return {
        ok: false,
        codigo: "sin_permiso",
        mensaje:
          error.motivo === "sin_sesion"
            ? `Inicia sesión para ${accion} reservas.`
            : `No tienes permiso para ${accion} reservas.`,
      };
    }
    throw error;
  }
}

export async function consultarDetalleBoletoOperadorAction(
  id: unknown,
): Promise<ResultadoDetalleBoletoOperadorUI> {
  const denegado = await comprobarOperador();
  if (denegado) return denegado;

  const parseo = esquemaConsultaDetalleBoleto.safeParse({ boletoId: id });
  if (!parseo.success) {
    return {
      ok: false,
      codigo: "no_encontrado",
      mensaje: "No encontramos el boleto solicitado.",
    };
  }

  try {
    const detalle = await consultarDetalleBoletoOperador(parseo.data.boletoId);
    if (!detalle) {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: "No encontramos el boleto solicitado.",
      };
    }

    const qrDataUrl = await generarQrDataUrlSerial(detalle.serial);
    return { ok: true, boleto: { ...detalle, qrDataUrl } };
  } catch (error) {
    console.error("Error al consultar el detalle del boleto", error);
    return {
      ok: false,
      codigo: "error",
      mensaje: "No pudimos consultar el boleto. Inténtalo de nuevo.",
    };
  }
}

export async function cancelarReservaOperadorAction(
  id: unknown,
): Promise<ResultadoCancelarReservaOperadorUI> {
  const denegado = await comprobarOperador("cancelar");
  if (denegado) return denegado;

  const parseo = esquemaConsultaDetalleBoleto.safeParse({ boletoId: id });
  if (!parseo.success) {
    return {
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_RESERVA_NO_ENCONTRADA_OPERADOR,
    };
  }

  try {
    const resultado = await cancelarReservaOperador({
      boletoId: parseo.data.boletoId,
    });
    switch (resultado.estado) {
      case "cancelada":
        return {
          ok: true,
          boletoId: resultado.boletoId,
          reembolso: resultado.reembolso,
        };
      case "no_encontrada":
        return {
          ok: false,
          codigo: "no_encontrado",
          mensaje: resultado.motivo,
        };
      case "no_cancelable":
        return {
          ok: false,
          codigo: "no_cancelable",
          mensaje: resultado.mensaje,
        };
      case "reembolso_rechazado":
      case "error_persistencia":
        return { ok: false, codigo: "error", mensaje: resultado.motivo };
    }
  } catch (error) {
    console.error("Error al cancelar la reserva desde el panel", error);
    return {
      ok: false,
      codigo: "error",
      mensaje: MENSAJE_ERROR_CANCELACION,
    };
  }
}
