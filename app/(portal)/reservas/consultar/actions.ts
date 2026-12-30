"use server";

import {
  MENSAJE_BOLETO_NO_ENCONTRADO,
  MENSAJE_ERROR_CANCELACION,
  cancelarReservaVisitante,
  consultarBoletoVisitante,
  esquemaConsultaBoletoVisitante,
  generarQrDataUrlSerial,
} from "@/modules/ventas";
import type {
  RespuestaCancelacionReservaUI,
  RespuestaConsultaBoletoUI,
} from "@/components/portal/consulta-boletos/tipos";

export async function consultarBoletoVisitanteAction(
  datos: unknown,
): Promise<RespuestaConsultaBoletoUI> {
  const parseo = esquemaConsultaBoletoVisitante.safeParse(datos);
  if (!parseo.success) {
    return { estado: "no_encontrado", motivo: MENSAJE_BOLETO_NO_ENCONTRADO };
  }

  try {
    const resultado = await consultarBoletoVisitante(parseo.data);
    if (resultado.estado !== "encontrado") {
      return { estado: "no_encontrado", motivo: resultado.motivo };
    }

    const qrDataUrl = await generarQrDataUrlSerial(resultado.boleto.serial);
    return {
      estado: "encontrado",
      boleto: { ...resultado.boleto, qrDataUrl },
    };
  } catch (error) {
    console.error("Error al consultar el boleto del visitante", error);
    return {
      estado: "error",
      motivo:
        "No pudimos consultar el boleto en este momento. Inténtalo de nuevo.",
    };
  }
}

export async function cancelarReservaVisitanteAction(
  datos: unknown,
): Promise<RespuestaCancelacionReservaUI> {
  const parseo = esquemaConsultaBoletoVisitante.safeParse(datos);
  if (!parseo.success) {
    return { estado: "error", motivo: MENSAJE_BOLETO_NO_ENCONTRADO };
  }

  try {
    const resultado = await cancelarReservaVisitante(parseo.data);
    switch (resultado.estado) {
      case "cancelada":
        return {
          estado: "cancelada",
          boletoId: resultado.boletoId,
          reembolso: resultado.reembolso,
        };
      case "no_encontrada":
        return { estado: "error", motivo: resultado.motivo };
      case "no_cancelable":
        return { estado: "error", motivo: resultado.mensaje };
      case "reembolso_rechazado":
      case "error_persistencia":
        return { estado: "error", motivo: resultado.motivo };
    }
  } catch (error) {
    console.error("Error al cancelar la reserva del visitante", error);
    return { estado: "error", motivo: MENSAJE_ERROR_CANCELACION };
  }
}
