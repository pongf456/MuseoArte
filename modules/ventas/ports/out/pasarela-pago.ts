import type {
  ResultadoPago,
  ResultadoReembolso,
  SolicitudCobro,
  SolicitudReembolso,
} from "../../application/dto";

// Puerto de salida hacia la pasarela de pago.
// Contrato: `cobrar` intenta cobrar un monto y nunca lanza por rechazo de negocio;
// devuelve `approved` con identificador de transacción o `rejected` con motivo.
// `reembolsar` compensa un cobro aprobado cuando la persistencia posterior falla.
// El adaptador no expone reintentos, timeouts ni idempotencia (fuera de alcance).
export interface PasarelaPago {
  cobrar(solicitud: SolicitudCobro): Promise<ResultadoPago>;
  reembolsar(solicitud: SolicitudReembolso): Promise<ResultadoReembolso>;
}
