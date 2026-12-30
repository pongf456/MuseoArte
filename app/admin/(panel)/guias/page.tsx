import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { CircleAlert } from "lucide-react"
import { GestionGuias } from "@/components/admin/guias/gestion-guias"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { Skeleton } from "@/components/ui/skeleton"
import { consultarGuias, type DatosGestionGuiasDTO } from "@/modules/guias"
import { asignarIdiomasGuiaAction, registrarGuiaAction } from "./actions"

export const metadata: Metadata = {
  title: "Guías",
}

function EsqueletoGuias() {
  return (
    <div
      aria-busy="true"
      className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]"
    >
      <Skeleton className="h-96 w-full rounded-xl" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    </div>
  )
}

function ErrorCargaGuias() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No pudimos cargar los guías
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar los guías del museo. Recarga la página
        o inténtalo de nuevo en unos minutos.
      </p>
    </div>
  )
}

async function ContenidoGuias() {
  await io()

  let datos: DatosGestionGuiasDTO
  try {
    datos = await consultarGuias()
  } catch (error) {
    console.error("No se pudieron consultar los guías", error)
    return <ErrorCargaGuias />
  }

  return (
    <GestionGuias
      datosIniciales={datos}
      accionRegistrar={registrarGuiaAction}
      accionAsignarIdiomas={asignarIdiomasGuiaAction}
    />
  )
}

export default function GuiasPage() {
  return (
    <RequerirRol roles={["operator"]}>
      <section
        aria-labelledby="guias-title"
        className="flex max-w-5xl flex-col gap-6"
      >
        <header className="flex flex-col gap-2">
          <h1
            id="guias-title"
            className="font-heading text-3xl font-semibold"
          >
            Guías
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Registra guías vinculados a usuarios activos del museo, consulta
            sus datos y asigna los idiomas del catálogo que acredita cada uno.
          </p>
        </header>
        <Suspense fallback={<EsqueletoGuias />}>
          <ContenidoGuias />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
