import { NextResponse, type NextRequest } from "next/server"
import { puedeAccederRuta } from "@/lib/admin/permisos-ruta"
import {
  NOMBRE_COOKIE_SESION,
  verificarTokenSesion,
} from "@/modules/identidad/adapters/token-sesion"
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario"
import {
  obtenerDetalleExposicion,
  parsearIdExposicion,
} from "@/modules/catalogo"

const RUTA_DETALLE_EXPOSICION = /^\/exposiciones\/([^/]+)\/?$/
// Ruta estática que llama a notFound(); su rewrite conserva el estado HTTP 404.
const RUTA_EXPOSICION_NO_ENCONTRADA = "/exposiciones/no-encontrada"

function respuestaExposicionNoEncontrada(request: NextRequest) {
  return NextResponse.rewrite(
    new URL(RUTA_EXPOSICION_NO_ENCONTRADA, request.url),
    { status: 404 },
  )
}

// Cache Components difiere el chequeo de existencia hasta después de enviar el
// shell; verificar id/existencia aquí permite responder 404 real antes de renderizar.
async function verificarDetalleExposicion(
  request: NextRequest,
): Promise<NextResponse> {
  const { pathname } = request.nextUrl
  if (pathname === "/exposiciones" || !pathname.startsWith("/exposiciones/")) {
    return NextResponse.next()
  }

  const segmento = RUTA_DETALLE_EXPOSICION.exec(pathname)?.[1]
  if (!segmento || segmento === "no-encontrada") {
    return NextResponse.next()
  }

  const id = parsearIdExposicion(segmento)
  if (id === null) return respuestaExposicionNoEncontrada(request)

  try {
    const exposicion = await obtenerDetalleExposicion(id)
    if (!exposicion) return respuestaExposicionNoEncontrada(request)
  } catch (error) {
    console.error("No se pudo verificar la exposición solicitada", error)
  }

  return NextResponse.next()
}

// Verificación optimista de sesión y rol en el borde; layout y páginas revalidan.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname === "/exposiciones" || pathname.startsWith("/exposiciones/")) {
    return verificarDetalleExposicion(request)
  }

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
  matcher: ["/admin/:path*", "/exposiciones/:path*"],
}
