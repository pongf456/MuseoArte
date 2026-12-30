// DTO de frontera para solicitar un cobro a la pasarela de pago.
export interface SolicitudCobro {
  /** Monto a cobrar en la unidad monetaria del sistema. No admite valores negativos. */
  monto: number;
  /**
   * Parámetro de prueba para forzar el resultado en el simulador.
   * La interfaz de compra/reserva lo usa para demostrar aprobación y rechazo.
   * No incluye datos de tarjeta ni información bancaria.
   */
  resultadoForzado?: "aprobado" | "rechazado";
}

// Resultado de un cobro. Unión discriminada por `estado`.
export type ResultadoPago =
  | {
      estado: "approved";
      idTransaccion: string;
      monto: number;
    }
  | {
      estado: "rejected";
      motivo: string;
      codigo?: "validacion" | "forzado";
    };

// Datos necesarios para compensar un cobro aprobado.
export interface SolicitudReembolso {
  idTransaccion: string;
  monto: number;
}

// Resultado de un reembolso simulado.
export type ResultadoReembolso =
  | {
      estado: "refunded";
      idTransaccion: string;
      monto: number;
    }
  | {
      estado: "rejected";
      motivo: string;
    };
