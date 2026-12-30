"use server";

import { headers } from "next/headers";
import {
  consultarToursVisitaGuiada,
  esquemaComandoReservaVisitaGuiada,
  esquemaConsultaToursVisitaGuiada,
  generarQrDataUrlSerial,
  reservarVisitaGuiada,
} from "@/modules/ventas";
import { obtenerIpCliente } from "@/lib/seguridad/ip-cliente";
import {
  consumirIntentoPublico,
  MENSAJE_LIMITE_INTENTOS,
} from "@/lib/seguridad/limitador-publico";
import type {
  RespuestaReservaUI,
  RespuestaToursUI,
} from "@/components/portal/reserva-visitas/tipos";

export async function consultarToursReservaAction(
  datos: unknown,
): Promise<RespuestaToursUI> {
  const ip = obtenerIpCliente(await headers());
  const limite = consumirIntentoPublico("consulta-tours", ip);
  if (!limite.permitido) {
    console.warn(
      "[seguridad] Consulta pública de tours bloqueada por límite de intentos",
    );
    return { estado: "error", motivo: MENSAJE_LIMITE_INTENTOS };
  }

  const parseo = esquemaConsultaToursVisitaGuiada.safeParse(datos);
  if (!parseo.success) {
    return {
      estado: "error",
      motivo: "Selecciona un idioma y una fecha de visita válidos.",
    };
  }

  try {
    const tours = await consultarToursVisitaGuiada(parseo.data);
    return { estado: "ok", tours };
  } catch (error) {
    console.error("Error al consultar los tours disponibles", error);
    return {
      estado: "error",
      motivo:
        "No pudimos consultar los tours disponibles en este momento. Inténtalo de nuevo.",
    };
  }
}

export async function reservarVisitaGuiadaAction(
  datos: unknown,
): Promise<RespuestaReservaUI> {
  const ip = obtenerIpCliente(await headers());
  const limite = consumirIntentoPublico("reserva", ip);
  if (!limite.permitido) {
    console.warn(
      "[seguridad] Reserva de visita guiada bloqueada por límite de intentos",
    );
    return { estado: "error", motivo: MENSAJE_LIMITE_INTENTOS };
  }

  const parseo = esquemaComandoReservaVisitaGuiada.safeParse(datos);
  if (!parseo.success) {
    return {
      estado: "rechazada",
      codigo: "validacion",
      motivo: "Revisa los datos de la reserva e inténtalo de nuevo.",
    };
  }

  try {
    const resultado = await reservarVisitaGuiada(parseo.data);

    if (resultado.estado !== "confirmada") {
      return resultado;
    }

    const boletos = await Promise.all(
      resultado.boletos.map(async (boleto) => ({
        id: boleto.id,
        serial: boleto.serial,
        names: boleto.names,
        surnames: boleto.surnames,
        visitDate: boleto.visitDate,
        unitPrice: boleto.unitPrice,
        finalPrice: boleto.finalPrice,
        qrDataUrl: await generarQrDataUrlSerial(boleto.serial),
      })),
    );

    return {
      estado: "confirmada",
      boletos,
      total: resultado.total,
      idTransaccion: resultado.pago.idTransaccion,
      tour: resultado.tour,
    };
  } catch (error) {
    console.error("Error al completar la reserva de visita guiada", error);
    return {
      estado: "error",
      motivo:
        "No pudimos completar la reserva en este momento. Tus datos se conservan; inténtalo de nuevo.",
    };
  }
}
