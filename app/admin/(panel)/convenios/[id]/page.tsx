import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { notFound } from "next/navigation"
import Link from "next/link"
import { CircleAlert } from "lucide-react"
import { DetalleConvenio } from "@/components/admin/convenios/detalle-convenio"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  obtenerDetalleConvenio,
  parsearIdConvenio,
  type ConvenioDetalleDTO,
} from "@/modules/convenios"
import {
  cerrarConvenioAction,
  formalizarConvenioAction,
  gestionarItemPrestamoAction,
  registrarRespuestaSolicitudPrestamoAction,
} from "../actions"

export const metadata: Metadata = {
  title: "Detalle de convenio",
}

type Params = Promise<{ id: string }>

function EsqueletoDetalleConvenio() {
  return (
    <div aria-busy="true" className="flex flex-col gap-6">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-44 w-full rounded-xl" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Skeleton className="h-56 w-full rounded-xl" />
    </div>
  )
}

function ErrorCargaConvenio() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h1 className="font-heading text-3xl font-semibold">
        No pudimos cargar el convenio
      </h1>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar los detalles del convenio de préstamo.
        Recarga la página o inténtalo de nuevo en unos minutos.
      </p>
      <Link
        href="/admin/convenios"
        className={buttonVariants({ variant: "outline" })}
      >
        Volver a convenios
      </Link>
    </div>
  )
}

async function ContenidoDetalleConvenio({ params }: { params: Params }) {
  const { id } = await params
  const idNumerico = parsearIdConvenio(id)
  if (idNumerico === null) notFound()

  await io()

  let convenio: ConvenioDetalleDTO | null
  try {
    convenio = await obtenerDetalleConvenio(idNumerico)
  } catch (error) {
    console.error("No se pudo consultar el detalle del convenio", error)
    return <ErrorCargaConvenio />
  }

  if (!convenio) notFound()

  return (
    <DetalleConvenio
      key={`${convenio.id}-${convenio.status}`}
      convenio={convenio}
      accionResponder={registrarRespuestaSolicitudPrestamoAction}
      accionFormalizar={formalizarConvenioAction}
      accionGestionarItem={gestionarItemPrestamoAction}
      accionCerrar={cerrarConvenioAction}
    />
  )
}

export default function DetalleConvenioPage({ params }: { params: Params }) {
  return (
    <RequerirRol roles={["curator"]}>
      <section
        aria-label="Detalle de convenio de préstamo"
        className="flex max-w-5xl flex-col gap-6"
      >
        <Suspense fallback={<EsqueletoDetalleConvenio />}>
          <ContenidoDetalleConvenio params={params} />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
