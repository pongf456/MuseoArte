"use client"

import Link from "next/link"
import { FilterXIcon, SearchIcon } from "lucide-react"
import type { ExposicionDTO } from "@/modules/catalogo/application"
import {
  ESTADOS_CONVENIO,
  ETIQUETAS_ESTADO_CONVENIO,
  type FiltrosConvenios as FiltrosConveniosValor,
} from "@/modules/convenios/domain"
import type { MuseoExternoDTO } from "@/modules/convenios/application"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const ESTILO_SELECT =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"

type FiltrosConveniosProps = {
  filtros: FiltrosConveniosValor
  hayFiltros: boolean
  museosExternos: MuseoExternoDTO[]
  exposicionesTemporales: ExposicionDTO[]
}

function FiltrosConvenios({
  filtros,
  hayFiltros,
  museosExternos,
  exposicionesTemporales,
}: FiltrosConveniosProps) {
  return (
    <form
      role="search"
      aria-label="Filtrar convenios de préstamo"
      method="get"
      action="/admin/convenios"
      className="grid gap-4 rounded-xl border bg-card p-4 text-card-foreground sm:grid-cols-2 xl:grid-cols-4"
    >
      <div className="flex flex-col gap-2 sm:col-span-2 xl:col-span-1">
        <Label htmlFor="filtro-convenio-q">Buscar</Label>
        <div className="relative">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="filtro-convenio-q"
            name="q"
            type="search"
            defaultValue={filtros.busqueda ?? ""}
            placeholder="Museo, exposición o #convenio"
            className="pl-8"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="filtro-convenio-estado">Estado</Label>
        <select
          id="filtro-convenio-estado"
          name="estado"
          defaultValue={filtros.estado ?? ""}
          className={ESTILO_SELECT}
        >
          <option value="">Todos los estados</option>
          {ESTADOS_CONVENIO.map((estado) => (
            <option key={estado} value={estado}>
              {ETIQUETAS_ESTADO_CONVENIO[estado]}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="filtro-convenio-museo">Museo externo</Label>
        <select
          id="filtro-convenio-museo"
          name="museo"
          defaultValue={
            filtros.externalMuseumId !== undefined
              ? String(filtros.externalMuseumId)
              : ""
          }
          className={ESTILO_SELECT}
        >
          <option value="">Todos los museos</option>
          {museosExternos.map((museo) => (
            <option key={museo.id} value={String(museo.id)}>
              {museo.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="filtro-convenio-exposicion">Exposición</Label>
        <select
          id="filtro-convenio-exposicion"
          name="exposicion"
          defaultValue={
            filtros.exhibitionId !== undefined
              ? String(filtros.exhibitionId)
              : ""
          }
          className={ESTILO_SELECT}
        >
          <option value="">Todas las exposiciones</option>
          {exposicionesTemporales.map((exposicion) => (
            <option key={exposicion.id} value={String(exposicion.id)}>
              {exposicion.title}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-end gap-2 sm:col-span-2 xl:col-span-4">
        <Button type="submit" className="w-full sm:w-auto">
          <SearchIcon aria-hidden="true" data-icon="inline-start" />
          Filtrar
        </Button>
        {hayFiltros && (
          <Link
            href="/admin/convenios"
            className={buttonVariants({ variant: "ghost" })}
          >
            <FilterXIcon aria-hidden="true" data-icon="inline-start" />
            Limpiar filtros
          </Link>
        )}
      </div>
    </form>
  )
}

export { FiltrosConvenios }
