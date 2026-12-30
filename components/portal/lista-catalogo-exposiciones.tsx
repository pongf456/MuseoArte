import type { ExposicionCatalogo } from "@/modules/catalogo/domain"
import {
  EstadoCatalogoVacio,
  EstadoSinResultados,
} from "./estado-catalogo-exposiciones"
import { TarjetaExposicion } from "./tarjeta-exposicion"

function ListaCatalogoExposiciones({
  exposiciones,
  hayFiltros,
}: {
  exposiciones: ExposicionCatalogo[]
  hayFiltros: boolean
}) {
  if (exposiciones.length === 0) {
    return hayFiltros ? <EstadoSinResultados /> : <EstadoCatalogoVacio />
  }

  return (
    <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {exposiciones.map((exposicion) => (
        <li key={exposicion.id} className="h-full">
          <TarjetaExposicion exposicion={exposicion} />
        </li>
      ))}
    </ul>
  )
}

export { ListaCatalogoExposiciones }
