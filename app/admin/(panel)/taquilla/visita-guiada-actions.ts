"use server";

import { ErrorAutorizacion, requerirRol } from "@/modules/identidad";
import {
  consultarToursVisitaGuiada,
  esquemaComandoReservaVisitaGuiada,
  esquemaConsultaToursVisitaGuiada,
  generarQrDataUrlSerial,
  reservarVisitaGuiada,
} from "@/modules/ventas";
import type {
  RespuestaReservaTaquillaUI,
  RespuestaToursTaquillaUI,
} from "@/components/admin/taquilla/tipos-visita-guiada";

// Las acciones son alcanzables por POST directo: revalidar el rol en cada invocación.
async function comprobarOperador(
  accion: "consultar" | "reservar",
): Promise<
  | { ok: false; codigo: "sin_permiso"; motivo: string }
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
        motivo:
          error.motivo === "sin_sesion"
            ? `Inicia sesión para ${accion} visitas guiadas en taquilla.`
            : `No tienes permiso para ${accion} visitas guiadas en taquilla.`,
      };
    }
    throw error;
  }
}

export async function consultarToursTaquillaAction(
  datos: unknown,
): Promise<RespuestaToursTaquillaUI> {
  const denegado = await comprobarOperador("consultar");
  if (denegado) {
    return { estado: "error", motivo: denegado.motivo };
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
    console.error("Error al consultar los tours disponibles en taquilla", error);
    return {
      estado: "error",
      motivo:
        "No pudimos consultar los tours disponibles en este momento. Inténtalo de nuevo.",
    };
  }
}

export async function reservarVisitaTaquillaAction(
  datos: unknown,
): Promise<RespuestaReservaTaquillaUI> {
  const denegado = await comprobarOperador("reservar");
  if (denegado) {
    return {
      estado: "rechazada",
      codigo: denegado.codigo,
      motivo: denegado.motivo,
    };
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
    console.error(
      "Error al registrar la reserva de visita guiada en taquilla",
      error,
    );
    return {
      estado: "error",
      motivo:
        "No pudimos completar la reserva en este momento. Los datos se conservan; inténtalo de nuevo.",
    };
  }
}
