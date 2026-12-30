import { cookies } from "next/headers"
import type { CookieSesion } from "../ports/out/cookie-sesion"
import {
  DURACION_SESION_SEGUNDOS,
  NOMBRE_COOKIE_SESION,
} from "./token-sesion"

// Uso exclusivo de servidor (Server Actions, Route Handlers y Server Components).
export class CookieSesionNext implements CookieSesion {
  async leer(): Promise<string | null> {
    const almacen = await cookies()
    return almacen.get(NOMBRE_COOKIE_SESION)?.value ?? null
  }

  async escribir(token: string): Promise<void> {
    const almacen = await cookies()
    almacen.set(NOMBRE_COOKIE_SESION, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: DURACION_SESION_SEGUNDOS,
    })
  }

  async eliminar(): Promise<void> {
    const almacen = await cookies()
    almacen.delete(NOMBRE_COOKIE_SESION)
  }
}
