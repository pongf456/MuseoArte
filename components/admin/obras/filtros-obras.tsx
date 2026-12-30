"use client"

import { FilterXIcon, SearchIcon } from "lucide-react"
import {
  ETIQUETAS_PROPIEDAD_OBRA,
  ETIQUETAS_TIPO_OBRA,
  PROPIEDADES_OBRA,
  TIPOS_OBRA,
} from "@/modules/inventario/domain"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type {
  EstadoFiltrosObras,
  FiltroPropiedadObra,
  FiltroTipoObra,
} from "./use-filtros-obras"

type FiltrosObrasProps = {
  idPrefijo: string
  estado: EstadoFiltrosObras
}

const OPCIONES_TIPO = [
  { value: "todos", label: "Todos los tipos" },
  ...TIPOS_OBRA.map((tipo) => ({
    value: tipo,
    label: ETIQUETAS_TIPO_OBRA[tipo],
  })),
]

const OPCIONES_PROPIEDAD = [
  { value: "todas", label: "Todas" },
  ...PROPIEDADES_OBRA.map((propiedad) => ({
    value: propiedad,
    label: ETIQUETAS_PROPIEDAD_OBRA[propiedad],
  })),
]

function FiltrosObras({ idPrefijo, estado }: FiltrosObrasProps) {
  const {
    busqueda,
    setBusqueda,
    tipo,
    setTipo,
    corriente,
    setCorriente,
    ubicacionId,
    setUbicacionId,
    propiedad,
    setPropiedad,
    corrientes,
    ubicaciones,
    hayFiltros,
    limpiarFiltros,
  } = estado

  const opcionesCorriente = [
    { value: "todas", label: "Todas las corrientes" },
    ...corrientes.map((valor) => ({ value: valor, label: valor })),
  ]

  const opcionesUbicacion = [
    { value: "todas", label: "Todas las ubicaciones" },
    ...ubicaciones.map((ubicacion) => ({
      value: String(ubicacion.id),
      label: ubicacion.name,
    })),
  ]

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 sm:p-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor={`${idPrefijo}-buscar`}>Buscar por nombre o autor</Label>
          <div className="relative">
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id={`${idPrefijo}-buscar`}
              type="search"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Ej.: Retrato, Lucía Ferrer"
              className="pl-8"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${idPrefijo}-tipo`}>Tipo</Label>
          <Select
            items={OPCIONES_TIPO}
            value={tipo}
            onValueChange={(valor) =>
              setTipo((valor ?? "todos") as FiltroTipoObra)
            }
          >
            <SelectTrigger id={`${idPrefijo}-tipo`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} side="bottom">
              <SelectGroup>
                {OPCIONES_TIPO.map((opcion) => (
                  <SelectItem key={opcion.value} value={opcion.value}>
                    {opcion.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${idPrefijo}-corriente`}>Corriente artística</Label>
          <Select
            items={opcionesCorriente}
            value={corriente}
            onValueChange={(valor) => setCorriente(valor ?? "todas")}
          >
            <SelectTrigger id={`${idPrefijo}-corriente`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} side="bottom">
              <SelectGroup>
                {opcionesCorriente.map((opcion) => (
                  <SelectItem key={opcion.value} value={opcion.value}>
                    {opcion.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${idPrefijo}-ubicacion`}>Ubicación</Label>
          <Select
            items={opcionesUbicacion}
            value={ubicacionId}
            onValueChange={(valor) => setUbicacionId(valor ?? "todas")}
          >
            <SelectTrigger id={`${idPrefijo}-ubicacion`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} side="bottom">
              <SelectGroup>
                {opcionesUbicacion.map((opcion) => (
                  <SelectItem key={opcion.value} value={opcion.value}>
                    {opcion.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${idPrefijo}-propiedad`}>Propiedad</Label>
          <Select
            items={OPCIONES_PROPIEDAD}
            value={propiedad}
            onValueChange={(valor) =>
              setPropiedad((valor ?? "todas") as FiltroPropiedadObra)
            }
          >
            <SelectTrigger id={`${idPrefijo}-propiedad`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} side="bottom">
              <SelectGroup>
                {OPCIONES_PROPIEDAD.map((opcion) => (
                  <SelectItem key={opcion.value} value={opcion.value}>
                    {opcion.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      {hayFiltros && (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={limpiarFiltros}
          >
            <FilterXIcon aria-hidden="true" data-icon="inline-start" />
            Limpiar filtros
          </Button>
        </div>
      )}
    </div>
  )
}

export { FiltrosObras }
