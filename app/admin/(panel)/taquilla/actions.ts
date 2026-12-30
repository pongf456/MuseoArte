"use server";

import { ErrorAutorizacion, requerirRol } from "@/modules/identidad";
import {
  comprarEntrada,
  esquemaComandoCompraEntrada,
  generarQrDataUrlSerial,
} from "@/modules/ventas";
import type { RespuestaTaquillaUI } from "@/components/admin/taquilla/tipos";

// La acción es alcanzable por POST directo: revalidar el rol en cada invocación.
export async function venderEntradaTaquillaAction(
  datos: unknown,
): Promise<RespuestaTaquillaUI> {
  try {
    await requerirRol("operator");
  } catch (error) {
    if (error instanceof ErrorAutorizacion) {
      return {
        estado: "rechazada",
        codigo: "sin_permiso",
        motivo:
          error.motivo === "sin_sesion"
            ? "Inicia sesión para vender entradas en taquilla."
            : "No tienes permiso para vender entradas en taquilla.",
      };
    }
    throw error;
  }

  const parseo = esquemaComandoCompraEntrada.safeParse(datos);
  if (!parseo.success) {
    return {
      estado: "rechazada",
      codigo: "validacion",
      motivo: "Revisa los datos de la venta e inténtalo de nuevo.",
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
    console.error("Error al vender entradas en taquilla", error);
    return {
      estado: "error",
      motivo:
        "No pudimos completar la venta en este momento. Los datos se conservan; inténtalo de nuevo.",
    };
  }
}
