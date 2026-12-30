"use client"

import Link from "next/link"
import { EyeIcon, Frame, SearchX } from "lucide-react"
import {
  ETIQUETAS_PROPIEDAD_OBRA,
  ETIQUETAS_TIPO_OBRA,
  type ObraResumenDTO,
} from "@/modules/inventario"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { FiltrosObras } from "./filtros-obras"
import { useFiltrosObras } from "./use-filtros-obras"

type GestionObrasProps = {
  obrasIniciales: ObraResumenDTO[]
  esEncargadoInventario: boolean
}

/** Consulta de solo lectura del inventario de obras. */
function GestionObras({
  obrasIniciales,
  esEncargadoInventario,
}: GestionObrasProps) {
  const estado = useFiltrosObras(obrasIniciales)
  const { filtradas, hayFiltros, limpiarFiltros } = estado
  const total = obrasIniciales.length

  const cantidad = hayFiltros
    ? `${filtradas.length} de ${total} ${
        total === 1 ? "obra" : "obras"
      }`
    : `${total} ${total === 1 ? "obra" : "obras"}`

  return (
    <div className="flex flex-col gap-4">
      <FiltrosObras idPrefijo="obras" estado={estado} />

      <p aria-live="polite" className="text-sm text-muted-foreground">
        {cantidad}
      </p>

      <Card className="py-0">
        {total === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Frame aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Aún no hay obras registradas</EmptyTitle>
              <EmptyDescription>
                {esEncargadoInventario
                  ? "Cuando el museo registre obras en el inventario aparecerán aquí para su consulta."
                  : "Cuando el museo registre obras en el inventario aparecerán aquí."}
              </EmptyDescription>
            </EmptyHeader>
            {esEncargadoInventario && (
              <EmptyContent>
                <Button
                  type="button"
                  disabled
                  aria-describedby="registro-obras-proximamente"
                >
                  Registrar primera obra
                </Button>
                <p
                  id="registro-obras-proximamente"
                  className="text-xs text-muted-foreground"
                >
                  El registro de obras estará disponible próximamente.
                </p>
              </EmptyContent>
            )}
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
          <Table>
            <TableCaption className="sr-only">
              Obras del inventario ordenadas por nombre
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col" className="px-4">
                  Nombre
                </TableHead>
                <TableHead scope="col" className="px-4">
                  Autor
                </TableHead>
                <TableHead scope="col" className="px-4">
                  Tipo
                </TableHead>
                <TableHead scope="col" className="px-4">
                  Ubicación
                </TableHead>
                <TableHead scope="col" className="px-4">
                  Propiedad
                </TableHead>
                <TableHead scope="col" className="px-4 text-right">
                  Detalle
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtradas.map((obra) => (
                <TableRow key={obra.id}>
                  <TableCell className="px-4 font-medium whitespace-normal">
                    <Link
                      href={`/admin/obras/${obra.id}`}
                      className="rounded-sm underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      {obra.name}
                    </Link>
                  </TableCell>
                  <TableCell className="px-4 whitespace-normal">
                    {obra.author}
                  </TableCell>
                  <TableCell className="px-4">
                    <Badge variant="outline">
                      {ETIQUETAS_TIPO_OBRA[obra.type]}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 whitespace-normal">
                    {obra.location.name}
                  </TableCell>
                  <TableCell className="px-4">
                    <Badge variant={obra.isOwned ? "secondary" : "default"}>
                      {obra.isOwned
                        ? ETIQUETAS_PROPIEDAD_OBRA.owned
                        : ETIQUETAS_PROPIEDAD_OBRA.borrowed}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      render={<Link href={`/admin/obras/${obra.id}`} />}
                      aria-label={`Ver detalle de ${obra.name}`}
                    >
                      <EyeIcon aria-hidden="true" data-icon="inline-start" />
                      Detalle
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  )
}

export { GestionObras }
