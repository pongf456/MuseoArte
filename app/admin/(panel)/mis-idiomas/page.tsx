import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { CircleAlert } from "lucide-react"
import { GestionMisIdiomas } from "@/components/admin/mis-idiomas/gestion-mis-idiomas"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { Skeleton } from "@/components/ui/skeleton"
import { requerirRol } from "@/modules/identidad"
import {
  consultarIdiomasGuia,
  type DatosIdiomasGuiaDTO,
} from "@/modules/guias"
import { agregarIdiomaAction, eliminarIdiomaAction } from "./actions"

export const metadata: Metadata = {
  title: "Mis idiomas",
}

function EsqueletoMisIdiomas() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  )
}

function ErrorCargaMisIdiomas() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No pudimos cargar tus idiomas
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar tus idiomas de trabajo. Recarga la
        página o inténtalo de nuevo en unos minutos.
      </p>
    </div>
  )
}

async function ContenidoMisIdiomas() {
  await io()

  let datos: DatosIdiomasGuiaDTO
  try {
    const sesion = await requerirRol("guide")
    datos = await consultarIdiomasGuia(sesion.id)
  } catch (error) {
    console.error("No se pudieron consultar los idiomas del guía", error)
    return <ErrorCargaMisIdiomas />
  }

  return (
    <GestionMisIdiomas
      datosIniciales={datos}
      accionAgregar={agregarIdiomaAction}
      accionEliminar={eliminarIdiomaAction}
    />
  )
}

export default function MisIdiomasPage() {
  return (
    <RequerirRol roles={["guide"]}>
      <section
        aria-labelledby="mis-idiomas-title"
        className="flex max-w-5xl flex-col gap-6"
      >
        <header className="flex flex-col gap-2">
          <h1
            id="mis-idiomas-title"
            className="font-heading text-3xl font-semibold"
          >
            Mis idiomas
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Consulta los idiomas que dominas, añade nuevos idiomas del catálogo
            o quita los que ya no atiendas. Las visitas guiadas solo se
            ofrecerán en los idiomas que tengas asignados.
          </p>
        </header>
        <Suspense fallback={<EsqueletoMisIdiomas />}>
          <ContenidoMisIdiomas />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
