import type { Metadata } from "next"
import { Suspense } from "react"
import { io } from "next/cache"
import { CircleAlert } from "lucide-react"
import { GestionObras } from "@/components/admin/obras/gestion-obras"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { Skeleton } from "@/components/ui/skeleton"
import { obtenerSesionActual } from "@/modules/identidad"
import {
  consultarObras,
  consultarUbicaciones,
  type ObraResumenDTO,
  type UbicacionDTO,
} from "@/modules/inventario"
import {
  consultarItemsPendientesTransito,
  consultarMuseosExternos,
  type ItemPrestamoPendienteDTO,
  type MuseoExternoDTO,
} from "@/modules/convenios"
import {
  registrarObraAction,
  registrarTransitoItemAction,
} from "./actions"

export const metadata: Metadata = {
  title: "Obras",
}

function EsqueletoObras() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <Skeleton className="h-28 w-full rounded-xl" />
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  )
}

function ErrorCargaObras() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No pudimos cargar las obras
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar el inventario de obras del museo.
        Recarga la página o inténtalo de nuevo en unos minutos.
      </p>
    </div>
  )
}

async function ContenidoObras() {
  await io()

  const sesion = await obtenerSesionActual()
  const esEncargadoInventario =
    sesion?.roles.includes("inventory_manager") ?? false

  let obras: ObraResumenDTO[]
  let ubicaciones: UbicacionDTO[] = []
  let museosExternos: MuseoExternoDTO[] = []
  let itemsPendientes: ItemPrestamoPendienteDTO[] = []
  try {
    obras = await consultarObras()
    if (esEncargadoInventario) {
      const [ubicacionesCargadas, museosCargados, itemsCargados] =
        await Promise.all([
          consultarUbicaciones(),
          consultarMuseosExternos(),
          consultarItemsPendientesTransito(),
        ])
      ubicaciones = ubicacionesCargadas
      museosExternos = museosCargados
      itemsPendientes = itemsCargados
    }
  } catch (error) {
    console.error("No se pudieron consultar las obras", error)
    return <ErrorCargaObras />
  }

  return (
    <GestionObras
      obrasIniciales={obras}
      esEncargadoInventario={esEncargadoInventario}
      ubicaciones={ubicaciones}
      museosExternos={museosExternos}
      itemsPendientesIniciales={itemsPendientes}
      accionRegistrarObra={registrarObraAction}
      accionRegistrarTransito={registrarTransitoItemAction}
    />
  )
}

export default function ObrasPage() {
  return (
    <RequerirRol roles={["curator", "inventory_manager"]}>
      <section
        aria-labelledby="obras-title"
        className="flex max-w-6xl flex-col gap-6"
      >
        <header className="flex flex-col gap-2">
          <h1
            id="obras-title"
            className="font-heading text-3xl font-semibold"
          >
            Obras
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Consulta el inventario de obras del museo. Busca por nombre o
            autor y filtra por tipo, corriente artística, ubicación y
            propiedad para revisar los datos artísticos y las exposiciones
            asociadas de cada obra. El encargado de inventario puede registrar
            nuevas obras, actualizar los datos de las obras existentes y
            marcar en tránsito ítems de préstamo de convenios formalizados.
          </p>
        </header>
        <Suspense fallback={<EsqueletoObras />}>
          <ContenidoObras />
        </Suspense>
      </section>
    </RequerirRol>
  )
}
