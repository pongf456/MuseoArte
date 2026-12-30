import type { ExposicionCatalogo } from "@/modules/catalogo/domain/exposicion"
import { EstadoVacioExposiciones } from "./estado-exposiciones"
import { TarjetaExposicion } from "./tarjeta-exposicion"

function ListaExposicionesDestacadas({
  exposiciones,
}: {
  exposiciones: ExposicionCatalogo[]
}) {
  if (exposiciones.length === 0) {
    return <EstadoVacioExposiciones />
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

export { ListaExposicionesDestacadas }
