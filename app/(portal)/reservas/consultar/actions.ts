"use server";

import { headers } from "next/headers";
import {
  MENSAJE_BOLETO_NO_ENCONTRADO,
  MENSAJE_ERROR_CANCELACION,
  cancelarReservaVisitante,
  consultarBoletoVisitante,
  esquemaConsultaBoletoVisitante,
  generarQrDataUrlSerial,
} from "@/modules/ventas";
import { obtenerIpCliente } from "@/lib/seguridad/ip-cliente";
import {
  consumirIntentoPublico,
  MENSAJE_LIMITE_INTENTOS,
} from "@/lib/seguridad/limitador-publico";
import type {
  RespuestaCancelacionReservaUI,
  RespuestaConsultaBoletoUI,
} from "@/components/portal/consulta-boletos/tipos";

function boletoIdSolicitado(datos: unknown): number | null {
  if (!datos || typeof datos !== "object") return null;
  const { modo, boletoId } = datos as { modo?: unknown; boletoId?: unknown };
  if (modo !== "datos") return null;
  return typeof boletoId === "number" &&
    Number.isSafeInteger(boletoId) &&
    boletoId > 0
    ? boletoId
    : null;
}

export async function consultarBoletoVisitanteAction(
  datos: unknown,
): Promise<RespuestaConsultaBoletoUI> {
  const ip = obtenerIpCliente(await headers());
  const limite = consumirIntentoPublico(
    "consulta",
    ip,
    boletoIdSolicitado(datos),
  );
  if (!limite.permitido) {
    console.warn(
      "[seguridad] Consulta pública de boleto bloqueada por límite de intentos",
    );
    return { estado: "error", motivo: MENSAJE_LIMITE_INTENTOS };
  }

  const parseo = esquemaConsultaBoletoVisitante.safeParse(datos);
  if (!parseo.success) {
    return { estado: "no_encontrado", motivo: MENSAJE_BOLETO_NO_ENCONTRADO };
  }

  try {
    const resultado = await consultarBoletoVisitante(parseo.data);
    if (resultado.estado !== "encontrado") {
      console.warn("[seguridad] Consulta pública de boleto no acreditada");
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
  const ip = obtenerIpCliente(await headers());
  const limite = consumirIntentoPublico(
    "cancelacion",
    ip,
    boletoIdSolicitado(datos),
  );
  if (!limite.permitido) {
    console.warn(
      "[seguridad] Cancelación pública de reserva bloqueada por límite de intentos",
    );
    return { estado: "error", motivo: MENSAJE_LIMITE_INTENTOS };
  }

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
        console.warn(
          "[seguridad] Cancelación pública de reserva no acreditada",
        );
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
