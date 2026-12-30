import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { notFound } from "next/navigation"
import Link from "next/link"
import { CircleAlert } from "lucide-react"
import { DetalleObra } from "@/components/admin/obras/detalle-obra"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  consultarUbicaciones,
  obtenerDetalleObra,
  parsearIdObra,
  type ObraDetalleDTO,
  type UbicacionDTO,
} from "@/modules/inventario"
import {
  consultarMuseosExternos,
  type MuseoExternoDTO,
} from "@/modules/convenios"
import { obtenerSesionActual } from "@/modules/identidad"
import { actualizarObraAction, eliminarObraAction } from "../actions"

export const metadata: Metadata = {
  title: "Detalle de obra",
}

type Params = Promise<{ id: string }>

function EsqueletoDetalleObra() {
  return (
    <div aria-busy="true" className="flex flex-col gap-6">
      <Skeleton className="h-8 w-32" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-9 w-80 max-w-full" />
        <Skeleton className="h-4 w-64" />
      </div>
      <Skeleton className="h-48 w-full rounded-xl" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    </div>
  )
}

function ErrorCargaObra() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h1 className="font-heading text-3xl font-semibold">
        No pudimos cargar la obra
      </h1>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar los detalles de la obra. Recarga la
        página o inténtalo de nuevo en unos minutos.
      </p>
      <Link
        href="/admin/obras"
        className={buttonVariants({ variant: "outline" })}
      >
        Volver a obras
      </Link>
    </div>
  )
}

async function ContenidoDetalleObra({ params }: { params: Params }) {
  const { id } = await params
  const idNumerico = parsearIdObra(id)
  if (idNumerico === null) notFound()

  await io()

  const sesion = await obtenerSesionActual()
  const esEncargadoInventario =
    sesion?.roles.includes("inventory_manager") ?? false

  let obra: ObraDetalleDTO | null
  let ubicaciones: UbicacionDTO[] = []
  let museosExternos: MuseoExternoDTO[] = []
  try {
    obra = await obtenerDetalleObra(idNumerico)
    if (obra && esEncargadoInventario) {
      const [ubicacionesCargadas, museosCargados] = await Promise.all([
        consultarUbicaciones(),
        consultarMuseosExternos(),
      ])
      ubicaciones = ubicacionesCargadas
      museosExternos = museosCargados
    }
  } catch (error) {
    console.error("No se pudo consultar el detalle de la obra", error)
    return <ErrorCargaObra />
  }

  if (!obra) notFound()

  return (
    <DetalleObra
      obra={obra}
      edicion={
        esEncargadoInventario
          ? {
              ubicaciones,
              museosExternos,
              accionActualizar: actualizarObraAction,
            }
          : undefined
      }
      eliminacion={
        esEncargadoInventario
          ? { accionEliminar: eliminarObraAction }
          : undefined
      }
    />
  )
}

export default function DetalleObraPage({ params }: { params: Params }) {
  return (
    <RequerirRol roles={["curator", "inventory_manager"]}>
      <section
        aria-label="Detalle de obra"
        className="flex max-w-5xl flex-col gap-6"
      >
        <Suspense fallback={<EsqueletoDetalleObra />}>
          <ContenidoDetalleObra params={params} />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
