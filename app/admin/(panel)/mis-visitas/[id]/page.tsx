import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { notFound } from "next/navigation"
import Link from "next/link"
import { CircleAlert } from "lucide-react"
import { DetalleVisita } from "@/components/admin/mis-visitas/detalle-visita"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { requerirRol } from "@/modules/identidad"
import {
  obtenerVisitaAsignada,
  parsearIdVisitaGuiada,
  type DetalleVisitaAsignadaDTO,
} from "@/modules/guias"

export const metadata: Metadata = {
  title: "Detalle de visita guiada",
}

type Params = Promise<{ id: string }>

function EsqueletoDetalleVisita() {
  return (
    <div aria-busy="true" className="flex flex-col gap-6">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-48 w-full rounded-xl" />
      <Skeleton className="h-56 w-full rounded-xl" />
    </div>
  )
}

function ErrorCargaVisita() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h1 className="font-heading text-3xl font-semibold">
        No pudimos cargar la visita
      </h1>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar los detalles de la visita guiada.
        Recarga la página o inténtalo de nuevo en unos minutos.
      </p>
      <Link
        href="/admin/mis-visitas"
        className={buttonVariants({ variant: "outline" })}
      >
        Volver a mis visitas
      </Link>
    </div>
  )
}

async function ContenidoDetalleVisita({ params }: { params: Params }) {
  const { id } = await params
  const idNumerico = parsearIdVisitaGuiada(id)
  if (idNumerico === null) notFound()

  await io()

  let visita: DetalleVisitaAsignadaDTO | null
  try {
    const sesion = await requerirRol("guide")
    visita = await obtenerVisitaAsignada(sesion.id, idNumerico)
  } catch (error) {
    console.error("No se pudo consultar el detalle de la visita guiada", error)
    return <ErrorCargaVisita />
  }

  if (!visita) notFound()

  return <DetalleVisita visita={visita} />
}

export default function DetalleVisitaPage({ params }: { params: Params }) {
  return (
    <RequerirRol roles={["guide"]}>
      <section
        aria-label="Detalle de visita guiada"
        className="flex max-w-5xl flex-col gap-6"
      >
        <Suspense fallback={<EsqueletoDetalleVisita />}>
          <ContenidoDetalleVisita params={params} />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
