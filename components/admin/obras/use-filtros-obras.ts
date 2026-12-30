"use client"

import { useMemo, useState } from "react"
import {
  filtrarObras,
  normalizarFiltrosObras,
  normalizarTextoObra,
  type PropiedadObra,
  type TipoObra,
} from "@/modules/inventario/domain"
import type { ObraResumenDTO } from "@/modules/inventario/application"

export type FiltroTipoObra = "todos" | TipoObra
export type FiltroPropiedadObra = "todas" | PropiedadObra

/** Estado compartido de búsqueda y filtros para listado y selector de obras. */
export function useFiltrosObras(obras: readonly ObraResumenDTO[]) {
  const [busqueda, setBusqueda] = useState("")
  const [tipo, setTipo] = useState<FiltroTipoObra>("todos")
  const [corriente, setCorriente] = useState("todas")
  const [ubicacionId, setUbicacionId] = useState("todas")
  const [propiedad, setPropiedad] = useState<FiltroPropiedadObra>("todas")

  const corrientes = useMemo(() => {
    const porClave = new Map<string, string>()
    for (const obra of obras) {
      const clave = normalizarTextoObra(obra.artisticMovement)
      if (!porClave.has(clave)) porClave.set(clave, obra.artisticMovement)
    }
    return [...porClave.values()].sort((a, b) => a.localeCompare(b, "es"))
  }, [obras])

  const ubicaciones = useMemo(() => {
    const porId = new Map<number, string>()
    for (const obra of obras) {
      if (!porId.has(obra.location.id)) porId.set(obra.location.id, obra.location.name)
    }
    return [...porId.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, "es") || a.id - b.id)
  }, [obras])

  const filtros = useMemo(
    () =>
      normalizarFiltrosObras({
        busqueda,
        tipo: tipo === "todos" ? undefined : tipo,
        corriente: corriente === "todas" ? undefined : corriente,
        ubicacionId: ubicacionId === "todas" ? undefined : Number(ubicacionId),
        propiedad: propiedad === "todas" ? undefined : propiedad,
      }),
    [busqueda, tipo, corriente, ubicacionId, propiedad],
  )

  const filtradas = useMemo(() => filtrarObras(obras, filtros), [obras, filtros])

  const hayFiltros =
    busqueda.trim() !== "" ||
    tipo !== "todos" ||
    corriente !== "todas" ||
    ubicacionId !== "todas" ||
    propiedad !== "todas"

  const limpiarFiltros = () => {
    setBusqueda("")
    setTipo("todos")
    setCorriente("todas")
    setUbicacionId("todas")
    setPropiedad("todas")
  }

  return {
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
    filtros,
    filtradas,
    hayFiltros,
    limpiarFiltros,
  }
}

export type EstadoFiltrosObras = ReturnType<typeof useFiltrosObras>
