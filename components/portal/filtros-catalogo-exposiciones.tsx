import { SearchIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { TipoExposicion } from "@/modules/catalogo/domain"

type FiltrosCatalogoExposicionesProps = {
  busqueda?: string
  tipo?: TipoExposicion
}

/**
 * Filtros del catálogo en formulario GET nativo: funciona sin JavaScript y
 * conserva ambos criterios en la URL. El selector es nativo porque el Select
 * de Base UI depende de JS para abrirse y enviar el valor.
 */
function FiltrosCatalogoExposiciones({
  busqueda,
  tipo,
}: FiltrosCatalogoExposicionesProps) {
  return (
    <form
      role="search"
      aria-label="Filtrar exposiciones"
      method="get"
      action="/exposiciones"
      className="grid gap-4 rounded-xl border bg-card p-4 text-card-foreground sm:grid-cols-[minmax(0,1fr)_minmax(12rem,15rem)_auto] sm:items-end sm:p-5"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="buscar-exposicion">Buscar por título</Label>
        <div className="relative">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="buscar-exposicion"
            name="q"
            type="search"
            defaultValue={busqueda ?? ""}
            placeholder="Ej.: Luz y materia"
            className="pl-8"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="filtrar-tipo">Tipo de exposición</Label>
        <select
          id="filtrar-tipo"
          name="tipo"
          defaultValue={tipo ?? ""}
          className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
        >
          <option value="">Todas</option>
          <option value="permanent">Permanentes</option>
          <option value="temporary">Temporales</option>
        </select>
      </div>

      <Button type="submit" className="w-full sm:w-auto">
        <SearchIcon data-icon="inline-start" aria-hidden="true" />
        Filtrar
      </Button>
    </form>
  )
}

export { FiltrosCatalogoExposiciones }
