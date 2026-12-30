import {
  LimitadorEnMemoria,
  type EstadoLimite,
  type OpcionesLimitador,
  type ReglaLimite,
} from "./limitador"

// Reglas por acción pública. Ajustables sin tocar cada server action.
// En memoria: una sola instancia del servidor; se reinicia con el proceso.
export const REGLA_PUBLICA_COMPRA_POR_IP: ReglaLimite = {
  limite: 10,
  ventanaMs: 10 * 60_000,
  bloqueoMs: 15 * 60_000,
}

export const REGLA_PUBLICA_RESERVA_POR_IP: ReglaLimite = {
  limite: 10,
  ventanaMs: 10 * 60_000,
  bloqueoMs: 15 * 60_000,
}

export const REGLA_PUBLICA_CONSULTA_TOURS_POR_IP: ReglaLimite = {
  limite: 30,
  ventanaMs: 10 * 60_000,
  bloqueoMs: 10 * 60_000,
}

export const REGLA_PUBLICA_CONSULTA_POR_IP: ReglaLimite = {
  limite: 10,
  ventanaMs: 10 * 60_000,
  bloqueoMs: 30 * 60_000,
}

export const REGLA_PUBLICA_CONSULTA_POR_BOLETO: ReglaLimite = {
  limite: 5,
  ventanaMs: 15 * 60_000,
  bloqueoMs: 30 * 60_000,
}

export const REGLA_PUBLICA_CANCELACION_POR_IP: ReglaLimite = {
  limite: 5,
  ventanaMs: 15 * 60_000,
  bloqueoMs: 30 * 60_000,
}

export const REGLA_PUBLICA_CANCELACION_POR_BOLETO: ReglaLimite = {
  limite: 3,
  ventanaMs: 15 * 60_000,
  bloqueoMs: 30 * 60_000,
}

export const MENSAJE_LIMITE_INTENTOS =
  "Demasiados intentos. Espera unos minutos antes de volver a intentarlo."

export type AccionPublicaLimitada =
  | "compra"
  | "reserva"
  | "consulta-tours"
  | "consulta"
  | "cancelacion"

interface ReglaConClave {
  clave: string
  regla: ReglaLimite
}

function reglasPara(
  accion: AccionPublicaLimitada,
  ip: string,
  boletoId: number | null,
): ReglaConClave[] {
  switch (accion) {
    case "compra":
      return [
        {
          clave: `publico:compra:ip:${ip}`,
          regla: REGLA_PUBLICA_COMPRA_POR_IP,
        },
      ]
    case "reserva":
      return [
        {
          clave: `publico:reserva:ip:${ip}`,
          regla: REGLA_PUBLICA_RESERVA_POR_IP,
        },
      ]
    case "consulta-tours":
      return [
        {
          clave: `publico:consulta-tours:ip:${ip}`,
          regla: REGLA_PUBLICA_CONSULTA_TOURS_POR_IP,
        },
      ]
    case "consulta": {
      const reglas: ReglaConClave[] = [
        {
          clave: `publico:consulta:ip:${ip}`,
          regla: REGLA_PUBLICA_CONSULTA_POR_IP,
        },
      ]
      if (boletoId !== null) {
        reglas.push({
          clave: `publico:consulta:boleto:${boletoId}`,
          regla: REGLA_PUBLICA_CONSULTA_POR_BOLETO,
        })
      }
      return reglas
    }
    case "cancelacion": {
      const reglas: ReglaConClave[] = [
        {
          clave: `publico:cancelacion:ip:${ip}`,
          regla: REGLA_PUBLICA_CANCELACION_POR_IP,
        },
      ]
      if (boletoId !== null) {
        reglas.push({
          clave: `publico:cancelacion:boleto:${boletoId}`,
          regla: REGLA_PUBLICA_CANCELACION_POR_BOLETO,
        })
      }
      return reglas
    }
  }
}

export class LimitadorPublico {
  private limitador: LimitadorEnMemoria

  constructor(private readonly opciones: OpcionesLimitador = {}) {
    this.limitador = new LimitadorEnMemoria(opciones)
  }

  /**
   * Comprueba todas las reglas de la acción y, si ninguna está bloqueada,
   * registra el intento en cada una. Si se alcanza el límite, las llamadas
   * siguientes quedan bloqueadas hasta cumplir el tiempo de bloqueo.
   */
  consumir(
    accion: AccionPublicaLimitada,
    ip: string,
    boletoId: number | null = null,
  ): EstadoLimite {
    const reglas = reglasPara(accion, ip, boletoId)
    for (const { clave, regla } of reglas) {
      const estado = this.limitador.comprobar(clave, regla)
      if (!estado.permitido) return estado
    }
    for (const { clave, regla } of reglas) {
      this.limitador.registrarFallo(clave, regla)
    }
    return { permitido: true }
  }

  /** Solo para pruebas: descarta todos los registros en memoria. */
  reiniciar(): void {
    this.limitador = new LimitadorEnMemoria(this.opciones)
  }
}

const limitadorPublico = new LimitadorPublico()

export function consumirIntentoPublico(
  accion: AccionPublicaLimitada,
  ip: string,
  boletoId: number | null = null,
): EstadoLimite {
  return limitadorPublico.consumir(accion, ip, boletoId)
}

/** Solo para pruebas: reinicia el limitador público compartido. */
export function reiniciarLimitadorPublico(): void {
  limitadorPublico.reiniciar()
}
