import { io } from "next/cache"
import { notFound } from "next/navigation"
import {
  obtenerDetalleExposicion,
  parsearIdExposicion,
  type ExposicionDetalle,
} from "@/modules/catalogo"
import { DetalleExposicion } from "./detalle-exposicion"
import { EstadoErrorDetalleExposicion } from "./estado-detalle-exposicion"

type Params = Promise<{ id: string }>

async function ContenidoDetalleExposicion({ params }: { params: Params }) {
  const { id } = await params
  const idNumerico = parsearIdExposicion(id)
  if (idNumerico === null) notFound()

  await io()

  let exposicion: ExposicionDetalle | null
  try {
    exposicion = await obtenerDetalleExposicion(idNumerico)
  } catch (error) {
    console.error("No se pudo consultar el detalle de la exposición", error)
    return <EstadoErrorDetalleExposicion />
  }

  if (!exposicion) notFound()

  return <DetalleExposicion exposicion={exposicion} />
}

export { ContenidoDetalleExposicion }
