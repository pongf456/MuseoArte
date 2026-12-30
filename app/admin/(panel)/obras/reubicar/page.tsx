import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import Link from "next/link"
import { CircleAlert } from "lucide-react"
import { ReubicarObras } from "@/components/admin/obras/reubicar-obras"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  consultarObrasEnTransito,
  consultarUbicaciones,
  type ObraEnTransitoDTO,
  type UbicacionDTO,
} from "@/modules/inventario"
import { reubicarObraAction } from "../actions"

export const metadata: Metadata = {
  title: "Reubicar obras",
}

function EsqueletoReubicarObras() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <Skeleton className="h-28 w-full rounded-xl" />
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  )
}

function ErrorCargaReubicarObras() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No pudimos cargar las obras en tránsito
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar las obras en tránsito o las
        ubicaciones disponibles. Recarga la página o inténtalo de nuevo en
        unos minutos.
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

async function ContenidoReubicarObras() {
  await io()

  let obras: ObraEnTransitoDTO[]
  let ubicaciones: UbicacionDTO[]
  try {
    ;[obras, ubicaciones] = await Promise.all([
      consultarObrasEnTransito(),
      consultarUbicaciones(),
    ])
  } catch (error) {
    console.error("No se pudieron consultar las obras en tránsito", error)
    return <ErrorCargaReubicarObras />
  }

  return (
    <ReubicarObras
      obrasIniciales={obras}
      ubicaciones={ubicaciones}
      accionReubicar={reubicarObraAction}
    />
  )
}

export default function ReubicarObrasPage() {
  return (
    <RequerirRol roles={["inventory_manager"]}>
      <section
        aria-labelledby="reubicar-obras-title"
        className="flex max-w-6xl flex-col gap-6"
      >
        <header className="flex flex-col gap-2">
          <h1
            id="reubicar-obras-title"
            className="font-heading text-3xl font-semibold"
          >
            Reubicar obras
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Cambia la ubicación actual de las obras en tránsito seleccionando
            una sala o bóveda existente como destino durante su préstamo.
          </p>
        </header>
        <Suspense fallback={<EsqueletoReubicarObras />}>
          <ContenidoReubicarObras />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
