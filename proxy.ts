import { NextResponse, type NextRequest } from "next/server"
import { puedeAccederRuta } from "@/lib/admin/permisos-ruta"
import {
  NOMBRE_COOKIE_SESION,
  verificarTokenSesion,
} from "@/modules/identidad/adapters/token-sesion"
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario"

// Verificación optimista de sesión y rol en el borde; layout y páginas revalidan.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const esLogin = pathname === "/admin/login"
  const token = request.cookies.get(NOMBRE_COOKIE_SESION)?.value

  let sesion: UsuarioSesion | null = null
  if (token) {
    try {
      sesion = await verificarTokenSesion(token)
    } catch {
      sesion = null
    }
  }

  if (esLogin) {
    return sesion
      ? NextResponse.redirect(new URL("/admin", request.url))
      : NextResponse.next()
  }

  if (!sesion) {
    return NextResponse.redirect(new URL("/admin/login", request.url))
  }

  if (!puedeAccederRuta(sesion.roles, pathname)) {
    const denegado = new URL("/admin/acceso-denegado", request.url)
    denegado.searchParams.set("ruta", pathname)
    return NextResponse.redirect(denegado)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/admin/:path*"],
}
