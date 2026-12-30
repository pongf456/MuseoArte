import type {
  ResultadoPago,
  ResultadoReembolso,
  SolicitudCobro,
  SolicitudReembolso,
} from "../application/dto";
import type { PasarelaPago } from "../ports/out/pasarela-pago";

// Adaptador simulado: sin red, sin proveedores externos, sin datos bancarios.
// No persiste estado; el identificador de transacción es solo informativo.
export class PasarelaPagoSimulada implements PasarelaPago {
  async cobrar(solicitud: SolicitudCobro): Promise<ResultadoPago> {
    if (!Number.isFinite(solicitud.monto) || solicitud.monto < 0) {
      return {
        estado: "rejected",
        motivo: "Monto inválido: debe ser un número finito no negativo",
        codigo: "validacion",
      };
    }

    if (solicitud.resultadoForzado === "rechazado") {
      return {
        estado: "rejected",
        motivo: "Pago rechazado por el simulador",
        codigo: "forzado",
      };
    }

    return {
      estado: "approved",
      idTransaccion: this.generarIdTransaccion(),
      monto: solicitud.monto,
    };
  }

  async reembolsar(solicitud: SolicitudReembolso): Promise<ResultadoReembolso> {
    if (!solicitud.idTransaccion.trim()) {
      return { estado: "rejected", motivo: "Identificador de transacción requerido" };
    }
    if (!Number.isFinite(solicitud.monto) || solicitud.monto < 0) {
      return { estado: "rejected", motivo: "Monto inválido: debe ser un número finito no negativo" };
    }

    return {
      estado: "refunded",
      idTransaccion: solicitud.idTransaccion,
      monto: solicitud.monto,
    };
  }

  private generarIdTransaccion(): string {
    return `sim-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }
}
