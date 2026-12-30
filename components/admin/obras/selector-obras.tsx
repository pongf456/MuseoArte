"use client"

import { Frame, SearchX } from "lucide-react"
import {
  ETIQUETAS_PROPIEDAD_OBRA,
  ETIQUETAS_TIPO_OBRA,
} from "@/modules/inventario/domain"
import type { ObraResumenDTO } from "@/modules/inventario/application"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { FiltrosObras } from "./filtros-obras"
import { useFiltrosObras } from "./use-filtros-obras"

type SelectorObrasProps = {
  obras: ObraResumenDTO[]
  onSeleccionar: (obra: ObraResumenDTO) => void
  seleccionadasIds?: readonly number[]
  idsExcluidos?: readonly number[]
  idPrefijo?: string
  etiquetaSeleccionar?: string
}

/** Selector reutilizable de obras con búsqueda y filtros (base para US-026). */
function SelectorObras({
  obras,
  onSeleccionar,
  seleccionadasIds = [],
  idsExcluidos = [],
  idPrefijo = "selector-obras",
  etiquetaSeleccionar = "Seleccionar",
}: SelectorObrasProps) {
  const estado = useFiltrosObras(obras)
  const { filtradas, hayFiltros, limpiarFiltros } = estado

  return (
    <div className="flex flex-col gap-4">
      <FiltrosObras idPrefijo={idPrefijo} estado={estado} />

      <p aria-live="polite" className="text-sm text-muted-foreground">
        {hayFiltros
          ? `${filtradas.length} de ${obras.length} ${
              obras.length === 1 ? "obra" : "obras"
            }`
          : `${obras.length} ${obras.length === 1 ? "obra" : "obras"}`}
      </p>

      <Card className="py-0">
        {obras.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Frame aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>No hay obras disponibles</EmptyTitle>
              <EmptyDescription>
                Cuando el inventario tenga obras registradas podrás
                seleccionarlas aquí.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : filtradas.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchX aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Sin resultados</EmptyTitle>
              <EmptyDescription>
                No hay obras que coincidan con la búsqueda o los filtros
                aplicados.
              </EmptyDescription>
            </EmptyHeader>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={limpiarFiltros}
            >
              Limpiar filtros
            </Button>
          </Empty>
        ) : (
          <ul className="divide-y">
            {filtradas.map((obra) => {
              const seleccionada = seleccionadasIds.includes(obra.id)
              const excluida = idsExcluidos.includes(obra.id)
              return (
                <li
                  key={obra.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="font-medium">{obra.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {obra.author} · {obra.artisticMovement}
                    </span>
                    <span className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">
                        {ETIQUETAS_TIPO_OBRA[obra.type]}
                      </Badge>
                      <Badge variant="secondary">
                        {obra.isOwned
                          ? ETIQUETAS_PROPIEDAD_OBRA.owned
                          : ETIQUETAS_PROPIEDAD_OBRA.borrowed}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {obra.location.name}
                      </span>
                    </span>
                  </div>
                  {excluida ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled
                      aria-label={`${obra.name} ya está asignada`}
                    >
                      Ya asignada
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant={seleccionada ? "default" : "outline"}
                      aria-pressed={seleccionada}
                      aria-label={`${etiquetaSeleccionar} ${obra.name}`}
                      onClick={() => onSeleccionar(obra)}
                    >
                      {seleccionada
                        ? "Seleccionada"
                        : etiquetaSeleccionar}
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}

export { SelectorObras }
