import {
  esCantidadEntradasValida,
  esExposicionVendible,
  esFechaISOValida,
  esIdPositivo,
  normalizarVisitante,
  validarVisitante,
  type NuevoBoleto,
} from "../domain/compra-entrada";
import {
  calcularPrecioEntrada,
  redondearImporte,
  validarTipoEntrada,
} from "../domain/precio-entrada";
import type { FirmadorSerial } from "../ports/out/firmador-serial";
import type { Boletos } from "../ports/out/boletos";
import type { ConsultaExposiciones } from "../ports/out/consulta-exposiciones";
import type { PasarelaPago } from "../ports/out/pasarela-pago";
import type { TiposEntrada } from "../ports/out/tipos-entrada";
import type { ComprarEntrada } from "../ports/in/comprar-entrada";
import { generarSerialBoletoConFirmador } from "./serial-boleto";
import type {
  BoletoEmitido,
  ComandoCompraEntrada,
  ResultadoCompra,
} from "./dto";

export interface DependenciasServicioCompraEntrada {
  consultaExposiciones: ConsultaExposiciones;
  tiposEntrada: TiposEntrada;
  boletos: Boletos;
  pasarelaPago: PasarelaPago;
  firmadorSerial: FirmadorSerial;
  ahora?: () => Date;
}

export class ServicioCompraEntrada implements ComprarEntrada {
  constructor(private readonly dependencias: DependenciasServicioCompraEntrada) {}

  async ejecutar(comando: ComandoCompraEntrada): Promise<ResultadoCompra> {
    const validacion = validarComando(comando);
    if (!validacion.ok) {
      return { estado: "rechazada", codigo: "validacion", motivo: validacion.motivo };
    }

    const { exhibitionId, ticketTypeId, visitDate, visitantes, resultadoPagoForzado } =
      validacion.datos;
    const { consultaExposiciones, tiposEntrada, boletos, pasarelaPago, firmadorSerial } =
      this.dependencias;
    const ahora = this.dependencias.ahora ?? (() => new Date());

    const exposicion = await consultaExposiciones.obtenerParaCompra(exhibitionId);
    if (!exposicion || !esExposicionVendible(exposicion, visitDate)) {
      return {
        estado: "rechazada",
        codigo: "exposicion_no_disponible",
        motivo:
          "La exposición seleccionada no existe o no está disponible para la fecha elegida.",
      };
    }

    const tipoEntrada = await tiposEntrada.obtenerPorId(ticketTypeId);
    if (!tipoEntrada) {
      return {
        estado: "rechazada",
        codigo: "validacion",
        motivo: "El tipo de entrada seleccionado no existe.",
      };
    }

    try {
      validarTipoEntrada(tipoEntrada);
    } catch {
      return {
        estado: "rechazada",
        codigo: "validacion",
        motivo: "El tipo de entrada seleccionado no es válido.",
      };
    }

    const precio = calcularPrecioEntrada(
      exposicion.ticketPrice,
      tipoEntrada.discountPercentage,
    );
    const total = redondearImporte(precio.final * visitantes.length);

    let pago;
    try {
      pago = await pasarelaPago.cobrar({
        monto: total,
        resultadoForzado: resultadoPagoForzado,
      });
    } catch (error) {
      console.error("La pasarela de pago falló al cobrar", error);
      return {
        estado: "rechazada",
        codigo: "pago_rechazado",
        motivo:
          "No pudimos procesar el pago. No se guardó ningún boleto; inténtalo de nuevo.",
      };
    }
    if (pago.estado === "rejected") {
      return {
        estado: "rechazada",
        codigo: "pago_rechazado",
        motivo:
          "El pago fue rechazado. No se guardó ningún boleto; puedes intentarlo de nuevo.",
      };
    }

    const purchasedAt = ahora();
    const nuevos: NuevoBoleto[] = visitantes.map((visitante) => ({
      exhibitionId: exposicion.id,
      ticketTypeId: tipoEntrada.id,
      tourId: null,
      names: visitante.names,
      surnames: visitante.surnames,
      unitPrice: precio.unitario,
      finalPrice: precio.final,
      purchasedAt,
      visitDate,
    }));

    let guardados;
    try {
      guardados = await boletos.guardarVarios(nuevos);
      if (!Array.isArray(guardados) || guardados.length !== nuevos.length) {
        throw new Error("La persistencia no devolvió todos los boletos");
      }
    } catch (error) {
      console.error("Falló la persistencia de boletos tras cobro aprobado", error);
      let reembolsado = false;
      try {
        const reembolso = await pasarelaPago.reembolsar({
          idTransaccion: pago.idTransaccion,
          monto: pago.monto,
        });
        reembolsado = reembolso.estado === "refunded";
      } catch (errorReembolso) {
        console.error("Falló el reembolso simulado de compensación", errorReembolso);
      }
      return {
        estado: "error_persistencia",
        motivo: reembolsado
          ? "No se pudo guardar la compra. El pago simulado fue reembolsado; no se emitió ningún boleto."
          : "No se pudo guardar la compra ni completar el reembolso simulado. No se emitió ningún boleto.",
        reembolsado,
      };
    }

    const boletosEmitidos: BoletoEmitido[] = guardados.map((boleto) => ({
      id: boleto.id,
      serial: generarSerialBoletoConFirmador(
        {
          id: boleto.id,
          names: boleto.names,
          surnames: boleto.surnames,
          exhibition_id: boleto.exhibitionId,
          ticket_type_id: boleto.ticketTypeId,
          tour_id: boleto.tourId,
          visit_date: boleto.visitDate,
          purchased_at: boleto.purchasedAt,
        },
        firmadorSerial,
      ),
      names: boleto.names,
      surnames: boleto.surnames,
      exhibitionId: boleto.exhibitionId,
      ticketTypeId: boleto.ticketTypeId,
      tourId: null,
      unitPrice: boleto.unitPrice,
      finalPrice: boleto.finalPrice,
      purchasedAt: boleto.purchasedAt.toISOString(),
      visitDate: boleto.visitDate,
    }));

    return {
      estado: "confirmada",
      boletos: boletosEmitidos,
      total,
      pago: { idTransaccion: pago.idTransaccion, monto: pago.monto },
    };
  }
}

type ResultadoValidacionComando =
  | {
      ok: true;
      datos: Omit<ComandoCompraEntrada, "visitantes"> & {
        visitantes: ComandoCompraEntrada["visitantes"];
      };
    }
  | { ok: false; motivo: string };

function validarComando(
  comando: ComandoCompraEntrada,
): ResultadoValidacionComando {
  if (!comando || typeof comando !== "object") {
    return { ok: false, motivo: "Los datos de la compra son inválidos." };
  }
  if (!esIdPositivo(comando.exhibitionId)) {
    return { ok: false, motivo: "Selecciona una exposición válida." };
  }
  if (!esIdPositivo(comando.ticketTypeId)) {
    return { ok: false, motivo: "Selecciona un tipo de entrada válido." };
  }
  if (!esFechaISOValida(comando.visitDate)) {
    return { ok: false, motivo: "Selecciona una fecha de visita válida." };
  }
  if (!Array.isArray(comando.visitantes)) {
    return { ok: false, motivo: "Los visitantes de la compra son inválidos." };
  }
  if (!esCantidadEntradasValida(comando.visitantes.length)) {
    return {
      ok: false,
      motivo: "La compra debe incluir entre 1 y 10 visitantes.",
    };
  }

  if (
    comando.resultadoPagoForzado !== undefined &&
    comando.resultadoPagoForzado !== "aprobado" &&
    comando.resultadoPagoForzado !== "rechazado"
  ) {
    return { ok: false, motivo: "El resultado del pago simulado es inválido." };
  }

  const visitantes = [];
  for (const visitante of comando.visitantes) {
    if (!validarVisitante(visitante)) {
      return {
        ok: false,
        motivo:
          "Cada visitante requiere nombres y apellidos de hasta 100 caracteres.",
      };
    }
    visitantes.push(normalizarVisitante(visitante));
  }

  return {
    ok: true,
    datos: {
      exhibitionId: comando.exhibitionId,
      ticketTypeId: comando.ticketTypeId,
      visitDate: comando.visitDate,
      visitantes,
      resultadoPagoForzado: comando.resultadoPagoForzado,
    },
  };
}
