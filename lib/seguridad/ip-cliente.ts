import { isIP } from "node:net"

// La app solo escucha en loopback y se publica vía Cloudflare Tunnel: esos
// encabezados son confiables mientras no exista acceso directo al servidor.
// Si se expone la app directamente, deben ignorarse o validarse en el borde.
const IP_DESCONOCIDA = "desconocida"

function primeraIpValida(valor: string | null): string | null {
  if (!valor) return null
  for (const candidato of valor.split(",")) {
    const recortado = candidato.trim()
    if (recortado.length > 0 && isIP(recortado) !== 0) {
      return recortado.toLowerCase()
    }
  }
  return null
}

export function obtenerIpCliente(encabezados: Headers): string {
  return (
    primeraIpValida(encabezados.get("cf-connecting-ip")) ??
    primeraIpValida(encabezados.get("x-real-ip")) ??
    primeraIpValida(encabezados.get("x-forwarded-for")) ??
    IP_DESCONOCIDA
  )
}
