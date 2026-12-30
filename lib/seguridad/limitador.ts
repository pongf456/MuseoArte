// Limitador de intentos en memoria por clave (ventana deslizante + bloqueo).
// Reutilizable por acciones sensibles; en una sola instancia del servidor.

export interface ReglaLimite {
  /** Fallos permitidos dentro de la ventana antes de bloquear. */
  limite: number
  /** Tamaño de la ventana deslizante en milisegundos. */
  ventanaMs: number
  /** Duración del bloqueo tras alcanzar el límite, en milisegundos. */
  bloqueoMs: number
}

export type EstadoLimite =
  | { permitido: true }
  | { permitido: false; reintentoEnMs: number }

interface Registro {
  intentos: number[]
  bloqueadoHasta: number
  ventanaMs: number
  bloqueoMs: number
  expiraEn: number
}

export interface OpcionesLimitador {
  ahora?: () => number
  intervaloLimpiezaMs?: number
}

export class LimitadorEnMemoria {
  private readonly registros = new Map<string, Registro>()
  private readonly ahora: () => number
  private readonly intervaloLimpiezaMs: number
  private ultimaLimpieza: number

  constructor(opciones: OpcionesLimitador = {}) {
    this.ahora = opciones.ahora ?? (() => Date.now())
    this.intervaloLimpiezaMs = opciones.intervaloLimpiezaMs ?? 60_000
    this.ultimaLimpieza = this.ahora()
  }

  comprobar(clave: string, regla: ReglaLimite): EstadoLimite {
    const ahora = this.ahora()
    this.purgarSiCorresponde(ahora)

    const registro = this.registros.get(clave)
    if (!registro) return { permitido: true }

    registro.ventanaMs = regla.ventanaMs
    registro.bloqueoMs = regla.bloqueoMs
    if (!this.depurar(registro, ahora)) {
      this.registros.delete(clave)
      return { permitido: true }
    }

    if (registro.bloqueadoHasta > ahora) {
      return {
        permitido: false,
        reintentoEnMs: registro.bloqueadoHasta - ahora,
      }
    }

    if (registro.intentos.length >= regla.limite) {
      registro.bloqueadoHasta = ahora + regla.bloqueoMs
      registro.intentos = []
      registro.expiraEn = registro.bloqueadoHasta
      return { permitido: false, reintentoEnMs: regla.bloqueoMs }
    }

    return { permitido: true }
  }

  registrarFallo(clave: string, regla: ReglaLimite): EstadoLimite {
    const ahora = this.ahora()
    this.purgarSiCorresponde(ahora)

    let registro = this.registros.get(clave)
    if (!registro) {
      registro = {
        intentos: [],
        bloqueadoHasta: 0,
        ventanaMs: regla.ventanaMs,
        bloqueoMs: regla.bloqueoMs,
        expiraEn: 0,
      }
      this.registros.set(clave, registro)
    }

    registro.ventanaMs = regla.ventanaMs
    registro.bloqueoMs = regla.bloqueoMs
    this.depurar(registro, ahora)

    if (registro.bloqueadoHasta > ahora) {
      return {
        permitido: false,
        reintentoEnMs: registro.bloqueadoHasta - ahora,
      }
    }

    registro.intentos.push(ahora)
    if (registro.intentos.length >= regla.limite) {
      registro.bloqueadoHasta = ahora + regla.bloqueoMs
      registro.intentos = []
      registro.expiraEn = registro.bloqueadoHasta
      return { permitido: false, reintentoEnMs: regla.bloqueoMs }
    }

    const ultimoIntento = registro.intentos[registro.intentos.length - 1]
    registro.expiraEn = Math.max(
      registro.bloqueadoHasta,
      ultimoIntento + registro.ventanaMs,
    )
    return { permitido: true }
  }

  limpiar(clave: string): void {
    this.registros.delete(clave)
  }

  /** Elimina registros caducados y devuelve cuántos se liberaron. */
  limpiarExpirados(): number {
    return this.limpiarExpiradosEn(this.ahora())
  }

  private limpiarExpiradosEn(ahora: number): number {
    this.ultimaLimpieza = ahora
    let eliminados = 0
    for (const [clave, registro] of this.registros) {
      if (registro.expiraEn <= ahora) {
        this.registros.delete(clave)
        eliminados += 1
      }
    }
    return eliminados
  }

  private purgarSiCorresponde(ahora: number): void {
    if (ahora - this.ultimaLimpieza >= this.intervaloLimpiezaMs) {
      this.limpiarExpiradosEn(ahora)
    }
  }

  // Devuelve false si el registro quedó sin intentos activos ni bloqueo.
  private depurar(registro: Registro, ahora: number): boolean {
    const inicioVentana = ahora - registro.ventanaMs
    registro.intentos = registro.intentos.filter(
      (instante) => instante > inicioVentana,
    )
    if (registro.bloqueadoHasta <= ahora) registro.bloqueadoHasta = 0

    if (registro.intentos.length === 0 && registro.bloqueadoHasta === 0) {
      registro.expiraEn = 0
      return false
    }

    const ultimoIntento = registro.intentos[registro.intentos.length - 1] ?? 0
    registro.expiraEn = Math.max(
      registro.bloqueadoHasta,
      ultimoIntento + registro.ventanaMs,
    )
    return true
  }
}
