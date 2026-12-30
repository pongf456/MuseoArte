import { createHmac, timingSafeEqual } from "node:crypto";
import type { FirmadorSerial } from "../ports/out/firmador-serial";

// Uso exclusivo de servidor: depende de node:crypto y de variables de entorno.
export const VARIABLE_ENTORNO_SECRETO_FIRMA = "TICKET_SIGNING_SECRET";

// Rotar TICKET_SIGNING_SECRET invalida todos los QR emitidos con el secreto anterior.
export function obtenerSecretoFirmaSerial(): string {
  const secreto = process.env.TICKET_SIGNING_SECRET;
  if (!secreto || secreto.trim().length === 0) {
    throw new Error(
      `Falta la variable de entorno ${VARIABLE_ENTORNO_SECRETO_FIRMA}: no se puede firmar ni verificar el serial del boleto`,
    );
  }
  return secreto;
}

export function validarSecretoFirmaSerial(): void {
  obtenerSecretoFirmaSerial();
}

export class FirmadorHmac implements FirmadorSerial {
  constructor(private readonly leerSecreto: () => string = obtenerSecretoFirmaSerial) {}

  firmar(contenido: string): string {
    return createHmac("sha256", this.leerSecreto())
      .update(contenido, "utf8")
      .digest("base64url");
  }

  verificar(contenido: string, firma: string): boolean {
    const esperada = Buffer.from(this.firmar(contenido), "utf8");
    const recibida = Buffer.from(firma, "utf8");
    if (esperada.length !== recibida.length) return false;
    return timingSafeEqual(esperada, recibida);
  }
}
