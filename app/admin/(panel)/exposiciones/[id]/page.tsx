import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { notFound } from "next/navigation"
import Link from "next/link"
import { CircleAlert } from "lucide-react"
import { DetalleExposicion } from "@/components/admin/exposiciones/detalle-exposicion"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  obtenerDetalleExposicionGestion,
  parsearIdExposicion,
  type DetalleExposicionGestionDTO,
} from "@/modules/catalogo"
import { consultarObras, type ObraResumenDTO } from "@/modules/inventario"
import {
  asignarObrasExposicionAction,
  desasignarObraExposicionAction,
} from "../actions"

export const metadata: Metadata = {
  title: "Detalle de exposición",
}

type Params = Promise<{ id: string }>

function EsqueletoDetalleExposicion() {
  return (
    <div aria-busy="true" className="flex flex-col gap-6">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-40 w-full rounded-xl" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Skeleton className="h-56 w-full rounded-xl" />
    </div>
  )
}

function ErrorCargaExposicion() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h1 className="font-heading text-3xl font-semibold">
        No pudimos cargar la exposición
      </h1>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar los detalles de la exposición. Recarga
        la página o inténtalo de nuevo en unos minutos.
      </p>
      <Link
        href="/admin/exposiciones"
        className={buttonVariants({ variant: "outline" })}
      >
        Volver a exposiciones
      </Link>
    </div>
  )
}

async function ContenidoDetalleExposicion({ params }: { params: Params }) {
  const { id } = await params
  const idNumerico = parsearIdExposicion(id)
  if (idNumerico === null) notFound()

  await io()

  let exposicion: DetalleExposicionGestionDTO | null
  try {
    exposicion = await obtenerDetalleExposicionGestion(idNumerico)
  } catch (error) {
    console.error("No se pudo consultar el detalle de la exposición", error)
    return <ErrorCargaExposicion />
  }

  if (!exposicion) notFound()

  let obras: ObraResumenDTO[]
  try {
    obras = await consultarObras()
  } catch (error) {
    console.error("No se pudieron consultar las obras del inventario", error)
    return <ErrorCargaExposicion />
  }

  return (
    <DetalleExposicion
      exposicion={exposicion}
      obras={obras}
      accionAsignar={asignarObrasExposicionAction}
      accionDesasignar={desasignarObraExposicionAction}
    />
  )
}

export default function DetalleExposicionPage({ params }: { params: Params }) {
  return (
    <RequerirRol roles={["curator"]}>
      <section
        aria-label="Detalle de exposición"
        className="flex max-w-5xl flex-col gap-6"
      >
        <Suspense fallback={<EsqueletoDetalleExposicion />}>
          <ContenidoDetalleExposicion params={params} />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
