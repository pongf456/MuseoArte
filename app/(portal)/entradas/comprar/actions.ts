"use server";

import { headers } from "next/headers";
import {
  comprarEntrada,
  esquemaComandoCompraEntrada,
  generarQrDataUrlSerial,
} from "@/modules/ventas";
import { obtenerIpCliente } from "@/lib/seguridad/ip-cliente";
import {
  consumirIntentoPublico,
  MENSAJE_LIMITE_INTENTOS,
} from "@/lib/seguridad/limitador-publico";
import type { RespuestaCompraUI } from "@/components/portal/compra-entradas/tipos";

export async function comprarEntradaAction(
  datos: unknown,
): Promise<RespuestaCompraUI> {
  const ip = obtenerIpCliente(await headers());
  const limite = consumirIntentoPublico("compra", ip);
  if (!limite.permitido) {
    console.warn(
      "[seguridad] Compra de entradas bloqueada por límite de intentos",
    );
    return { estado: "error", motivo: MENSAJE_LIMITE_INTENTOS };
  }

  const parseo = esquemaComandoCompraEntrada.safeParse(datos);
  if (!parseo.success) {
    return {
      estado: "rechazada",
      codigo: "validacion",
      motivo: "Revisa los datos de la compra e inténtalo de nuevo.",
    };
  }

  try {
    const resultado = await comprarEntrada(parseo.data);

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
    };
  } catch (error) {
    console.error("Error al completar la compra de entradas", error);
    return {
      estado: "error",
      motivo:
        "No pudimos completar la compra en este momento. Tus datos se conservan; inténtalo de nuevo.",
    };
  }
}
