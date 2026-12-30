"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { EyeIcon, Frame, PlusIcon, SearchX } from "lucide-react"
import {
  ETIQUETAS_PROPIEDAD_OBRA,
  ETIQUETAS_TIPO_OBRA,
  compararObras,
} from "@/modules/inventario/domain"
import type {
  ObraResumenDTO,
  UbicacionDTO,
} from "@/modules/inventario/application"
import type {
  ItemPrestamoPendienteDTO,
  MuseoExternoDTO,
} from "@/modules/convenios/application"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { FormularioObra } from "./formulario-obra"
import { TransitoPrestamos } from "./transito-prestamos"
import type {
  ResultadoRegistrarTransitoObraUI,
  ResultadoRegistroObraUI,
} from "./tipos"
import { useFiltrosObras } from "./use-filtros-obras"

type GestionObrasProps = {
  obrasIniciales: ObraResumenDTO[]
  esEncargadoInventario: boolean
  ubicaciones?: UbicacionDTO[]
  museosExternos?: MuseoExternoDTO[]
  itemsPendientesIniciales?: ItemPrestamoPendienteDTO[]
  accionRegistrarObra?: (datos: unknown) => Promise<ResultadoRegistroObraUI>
  accionRegistrarTransito?: (
    datos: unknown,
  ) => Promise<ResultadoRegistrarTransitoObraUI>
}

/** Consulta y registro del inventario de obras. */
function GestionObras({
  obrasIniciales,
  esEncargadoInventario,
  ubicaciones = [],
  museosExternos = [],
  itemsPendientesIniciales = [],
  accionRegistrarObra,
  accionRegistrarTransito,
}: GestionObrasProps) {
  const [obras, setObras] = useState<ObraResumenDTO[]>(() => [
    ...obrasIniciales,
  ])
  const [formularioAbierto, setFormularioAbierto] = useState(false)
  const estado = useFiltrosObras(obras)
  const { filtradas, hayFiltros, limpiarFiltros } = estado
  const total = obras.length
  const puedeRegistrar = esEncargadoInventario && Boolean(accionRegistrarObra)
  const puedeTransitar =
    esEncargadoInventario && Boolean(accionRegistrarTransito)
  const sinUbicaciones = ubicaciones.length === 0

  const cantidad = hayFiltros
    ? `${filtradas.length} de ${total} ${
        total === 1 ? "obra" : "obras"
      }`
    : `${total} ${total === 1 ? "obra" : "obras"}`

  const manejarGuardado = (obra: ObraResumenDTO) => {
    setObras((actuales) =>
      [...actuales.filter((actual) => actual.id !== obra.id), obra].sort(
        compararObras,
      ),
    )
    setFormularioAbierto(false)
    toast.success(`Se registró «${obra.name}».`)
  }

  return (
    <div className="flex flex-col gap-4">
      {puedeRegistrar && (
        <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium">Registro de obras</p>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Añade obras propias o prestadas indicando sus datos artísticos,
              valor asegurado y ubicación actual.
            </p>
          </div>
          <div className="flex flex-col items-start gap-1 sm:items-end">
            <Button
              type="button"
              onClick={() => setFormularioAbierto(true)}
              disabled={sinUbicaciones}
              aria-describedby={
                sinUbicaciones ? "obras-sin-ubicaciones" : undefined
              }
            >
              <PlusIcon aria-hidden="true" data-icon="inline-start" />
              Nueva obra
            </Button>
            {sinUbicaciones && (
              <p
                id="obras-sin-ubicaciones"
                className="max-w-xs text-xs text-muted-foreground sm:text-right"
              >
                No hay ubicaciones registradas. Un curador debe crear al menos
                una sala o bóveda en{" "}
                <Link
                  href="/admin/ubicaciones"
                  className="underline underline-offset-4 hover:text-foreground"
                >
                  Ubicaciones
                </Link>
                .
              </p>
            )}
          </div>
        </div>
      )}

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
                  ? "Registra la primera obra del inventario indicando sus datos artísticos, valor asegurado y ubicación."
                  : "Cuando el museo registre obras en el inventario aparecerán aquí."}
              </EmptyDescription>
            </EmptyHeader>
            {puedeRegistrar && (
              <EmptyContent>
                {sinUbicaciones ? (
                  <p className="text-sm text-muted-foreground">
                    No hay ubicaciones registradas. Un curador debe registrar
                    al menos una sala o bóveda antes de añadir obras.
                  </p>
                ) : (
                  <Button
                    type="button"
                    onClick={() => setFormularioAbierto(true)}
                  >
                    <PlusIcon aria-hidden="true" data-icon="inline-start" />
                    Registrar primera obra
                  </Button>
                )}
                {museosExternos.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Para registrar obras prestadas, un curador debe gestionar
                    primero los museos externos.
                  </p>
                )}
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

      {puedeTransitar && accionRegistrarTransito && (
        <TransitoPrestamos
          itemsIniciales={itemsPendientesIniciales}
          accionRegistrar={accionRegistrarTransito}
        />
      )}

      {puedeRegistrar && formularioAbierto && accionRegistrarObra && (
        <Dialog
          open
          onOpenChange={(abierto) => {
            if (!abierto) setFormularioAbierto(false)
          }}
        >
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Nueva obra</DialogTitle>
              <DialogDescription>
                Registra una obra propia o prestada indicando sus datos
                artísticos, valor asegurado y ubicación actual.
              </DialogDescription>
            </DialogHeader>
            <FormularioObra
              ubicaciones={ubicaciones}
              museosExternos={museosExternos}
              accionGuardar={accionRegistrarObra}
              onGuardado={manejarGuardado}
              onCancelar={() => setFormularioAbierto(false)}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

export { GestionObras }
