"use client"

import Link from "next/link"
import { useRef, useState } from "react"
import { toast } from "sonner"
import { ArrowLeft, CircleAlert, Frame, Plus, Unlink } from "lucide-react"
import type {
  DetalleExposicionGestionDTO,
  ObraAsignadaDTO,
} from "@/modules/catalogo/application"
import { ETIQUETAS_PROPIEDAD_OBRA } from "@/modules/inventario/domain"
import type { ObraResumenDTO } from "@/modules/inventario/application"
import {
  ETIQUETAS_TIPO_EXPOSICION,
  ETIQUETAS_TIPO_OBRA,
} from "@/lib/portal/etiquetas"
import { formatearPrecioBase, formatearRangoFechas } from "@/lib/portal/formato"
import { SelectorObras } from "@/components/admin/obras/selector-obras"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type {
  ResultadoAsignarObrasUI,
  ResultadoDesasignarObraUI,
} from "./tipos"

type DetalleExposicionProps = {
  exposicion: DetalleExposicionGestionDTO
  obras: ObraResumenDTO[]
  accionAsignar: (datos: unknown) => Promise<ResultadoAsignarObrasUI>
  accionDesasignar: (datos: unknown) => Promise<ResultadoDesasignarObraUI>
}

function AlertaError({ id, mensaje }: { id?: string; mensaje: string }) {
  return (
    <div
      id={id}
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{mensaje}</span>
    </div>
  )
}

function ordenarAsignadas(
  obras: readonly ObraAsignadaDTO[],
): ObraAsignadaDTO[] {
  return [...obras].sort(
    (a, b) => a.name.localeCompare(b.name, "es") || a.id - b.id,
  )
}

function aObraAsignada(obra: ObraResumenDTO): ObraAsignadaDTO {
  return {
    id: obra.id,
    name: obra.name,
    author: obra.author,
    type: obra.type,
    location: { id: obra.location.id, name: obra.location.name },
    isOwned: obra.isOwned,
  }
}

function Dato({
  etiqueta,
  children,
}: {
  etiqueta: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
      <dd className="text-sm font-medium text-foreground">{children}</dd>
    </div>
  )
}

function DetalleExposicion({
  exposicion,
  obras,
  accionAsignar,
  accionDesasignar,
}: DetalleExposicionProps) {
  const [asignadas, setAsignadas] = useState<ObraAsignadaDTO[]>(() =>
    ordenarAsignadas(exposicion.obrasAsignadas),
  )
  const [dialogoAsignar, setDialogoAsignar] = useState(false)
  const [seleccionadas, setSeleccionadas] = useState<number[]>([])
  const [enviandoAsignacion, setEnviandoAsignacion] = useState(false)
  const [errorAsignacion, setErrorAsignacion] = useState<string | null>(null)
  const enviandoAsignacionRef = useRef(false)

  const [obraADesasociar, setObraADesasociar] =
    useState<ObraAsignadaDTO | null>(null)
  const [desasociando, setDesasociando] = useState(false)
  const [errorDesasociar, setErrorDesasociar] = useState<string | null>(null)
  const desasociandoRef = useRef(false)

  const idsAsignados = asignadas.map((obra) => obra.id)
  const rangoFechas = formatearRangoFechas(exposicion)
  const precio = formatearPrecioBase(exposicion.ticketPrice)

  const abrirAsignar = () => {
    setSeleccionadas([])
    setErrorAsignacion(null)
    setDialogoAsignar(true)
  }

  const cerrarAsignar = () => {
    if (enviandoAsignacionRef.current) return
    setDialogoAsignar(false)
    setSeleccionadas([])
    setErrorAsignacion(null)
  }

  const alternarObra = (obra: ObraResumenDTO) => {
    if (enviandoAsignacionRef.current) return
    if (idsAsignados.includes(obra.id)) return
    setSeleccionadas((actuales) =>
      actuales.includes(obra.id)
        ? actuales.filter((id) => id !== obra.id)
        : [...actuales, obra.id],
    )
  }

  const confirmarAsignacion = async () => {
    if (enviandoAsignacionRef.current) return
    if (seleccionadas.length === 0) {
      setErrorAsignacion("Selecciona al menos una obra para asignar.")
      return
    }
    const idsSolicitados = [...seleccionadas]
    enviandoAsignacionRef.current = true
    setEnviandoAsignacion(true)
    setErrorAsignacion(null)
    try {
      const resultado = await accionAsignar({
        exhibitionId: exposicion.id,
        artworkIds: idsSolicitados,
      })
      if (!resultado.ok) {
        setErrorAsignacion(resultado.mensaje)
        return
      }
      setAsignadas((actuales) => {
        const yaAsignadas = new Set(actuales.map((obra) => obra.id))
        const nuevas = idsSolicitados
          .map((id) => obras.find((obra) => obra.id === id))
          .filter((obra): obra is ObraResumenDTO => Boolean(obra))
          .map(aObraAsignada)
          .filter((obra) => !yaAsignadas.has(obra.id))
        return ordenarAsignadas([...actuales, ...nuevas])
      })
      setDialogoAsignar(false)
      setSeleccionadas([])
      setErrorAsignacion(null)
      toast.success(
        idsSolicitados.length === 1
          ? "Se asignó 1 obra a la exposición."
          : `Se asignaron ${idsSolicitados.length} obras a la exposición.`,
      )
    } catch {
      setErrorAsignacion(
        "No se pudieron asignar las obras. Inténtalo de nuevo.",
      )
    } finally {
      enviandoAsignacionRef.current = false
      setEnviandoAsignacion(false)
    }
  }

  const abrirDesasociar = (obra: ObraAsignadaDTO) => {
    setErrorDesasociar(null)
    setObraADesasociar(obra)
  }

  const cerrarDesasociar = () => {
    if (desasociandoRef.current) return
    setObraADesasociar(null)
    setErrorDesasociar(null)
  }

  const confirmarDesasociar = async () => {
    if (!obraADesasociar || desasociandoRef.current) return
    const objetivo = obraADesasociar
    desasociandoRef.current = true
    setDesasociando(true)
    setErrorDesasociar(null)
    try {
      const resultado = await accionDesasignar({
        exhibitionId: exposicion.id,
        artworkId: objetivo.id,
      })
      if (!resultado.ok) {
        setErrorDesasociar(resultado.mensaje)
        return
      }
      setAsignadas((actuales) =>
        actuales.filter((obra) => obra.id !== objetivo.id),
      )
      setObraADesasociar(null)
      toast.success(`Se desasoció «${objetivo.name}» de la exposición.`)
    } catch {
      setErrorDesasociar(
        "No se pudo desasociar la obra. Inténtalo de nuevo.",
      )
    } finally {
      desasociandoRef.current = false
      setDesasociando(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link
          href="/admin/exposiciones"
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "-ml-2 w-fit",
          })}
        >
          <ArrowLeft aria-hidden="true" data-icon="inline-start" />
          Volver a exposiciones
        </Link>

        <Card>
          <CardHeader>
            <div>
              <Badge
                variant={
                  exposicion.type === "permanent" ? "outline" : "secondary"
                }
              >
                {ETIQUETAS_TIPO_EXPOSICION[exposicion.type]}
              </Badge>
            </div>
            <h1 className="font-heading text-3xl font-semibold text-balance">
              {exposicion.title}
            </h1>
            <CardDescription>
              Datos generales de la exposición y obras del inventario que la
              integran.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Dato etiqueta="Fechas">{rangoFechas ?? "Sin fechas"}</Dato>
              <Dato etiqueta="Precio base">{precio}</Dato>
            </dl>
          </CardContent>
        </Card>
      </div>

      <section
        aria-labelledby="obras-asignadas-title"
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <h2
              id="obras-asignadas-title"
              className="font-heading text-2xl font-semibold"
            >
              Obras asignadas
            </h2>
            <p aria-live="polite" className="text-sm text-muted-foreground">
              {asignadas.length === 0
                ? "Sin obras asignadas"
                : `${asignadas.length} ${
                    asignadas.length === 1 ? "obra asignada" : "obras asignadas"
                  }`}
            </p>
          </div>
          <Button type="button" onClick={abrirAsignar}>
            <Plus aria-hidden="true" data-icon="inline-start" />
            Asignar obras
          </Button>
        </div>

        <Card className="py-0">
          {asignadas.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Frame aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>Esta exposición aún no tiene obras asignadas</EmptyTitle>
                <EmptyDescription>
                  Usa «Asignar obras» para buscar y seleccionar piezas del
                  inventario del museo.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableCaption className="sr-only">
                Obras asignadas a la exposición {exposicion.title}
              </TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col" className="px-4">
                    Nombre
                  </TableHead>
                  <TableHead scope="col" className="px-4">
                    Autor
                  </TableHead>
                  <TableHead scope="col" className="px-4">
                    Tipo
                  </TableHead>
                  <TableHead scope="col" className="px-4">
                    Ubicación
                  </TableHead>
                  <TableHead scope="col" className="px-4">
                    Propiedad
                  </TableHead>
                  <TableHead scope="col" className="px-4 text-right">
                    Acciones
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {asignadas.map((obra) => (
                  <TableRow key={obra.id}>
                    <TableCell className="px-4 font-medium">
                      {obra.name}
                    </TableCell>
                    <TableCell className="px-4 text-muted-foreground">
                      {obra.author}
                    </TableCell>
                    <TableCell className="px-4">
                      <Badge variant="outline">
                        {ETIQUETAS_TIPO_OBRA[obra.type]}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4">
                      {obra.location.name}
                    </TableCell>
                    <TableCell className="px-4">
                      <Badge variant={obra.isOwned ? "secondary" : "default"}>
                        {obra.isOwned
                          ? ETIQUETAS_PROPIEDAD_OBRA.owned
                          : ETIQUETAS_PROPIEDAD_OBRA.borrowed}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        aria-label={`Desasociar ${obra.name}`}
                        onClick={() => abrirDesasociar(obra)}
                      >
                        <Unlink aria-hidden="true" data-icon="inline-start" />
                        Desasociar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <Dialog
        open={dialogoAsignar}
        onOpenChange={(abierto) => {
          if (!abierto) cerrarAsignar()
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Asignar obras</DialogTitle>
            <DialogDescription>
              Busca y selecciona una o varias obras del inventario para
              incorporarlas a «{exposicion.title}».
            </DialogDescription>
          </DialogHeader>

          {errorAsignacion && <AlertaError mensaje={errorAsignacion} />}

          <div className="flex max-h-[55vh] flex-col gap-3 overflow-y-auto pr-1">
            <SelectorObras
              obras={obras}
              onSeleccionar={alternarObra}
              seleccionadasIds={seleccionadas}
              idsExcluidos={idsAsignados}
              idPrefijo="asignar-obras"
            />
          </div>

          <p aria-live="polite" className="text-sm text-muted-foreground">
            {seleccionadas.length === 0
              ? "Ninguna obra seleccionada."
              : `${seleccionadas.length} ${
                  seleccionadas.length === 1
                    ? "obra seleccionada"
                    : "obras seleccionadas"
                }.`}
          </p>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={cerrarAsignar}
              disabled={enviandoAsignacion}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={confirmarAsignacion}
              disabled={enviandoAsignacion || seleccionadas.length === 0}
            >
              {enviandoAsignacion ? (
                <>
                  <Spinner aria-label="Asignando" data-icon="inline-start" />
                  Asignando…
                </>
              ) : seleccionadas.length === 0 ? (
                "Asignar obras"
              ) : (
                `Asignar ${
                  seleccionadas.length === 1
                    ? "1 obra"
                    : `${seleccionadas.length} obras`
                }`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(obraADesasociar)}
        onOpenChange={(abierto) => {
          if (!abierto) cerrarDesasociar()
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desasociar obra</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Desasociar «{obraADesasociar?.name}» de «{exposicion.title}»? La
              obra dejará de mostrarse en el catálogo público de la exposición.
              Podrás volver a asignarla cuando quieras.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {errorDesasociar && <AlertaError mensaje={errorDesasociar} />}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={desasociando}>
              Volver
            </AlertDialogCancel>
            <AlertDialogAction
              type="button"
              variant="destructive"
              onClick={confirmarDesasociar}
              disabled={desasociando}
            >
              {desasociando ? (
                <>
                  <Spinner
                    aria-label="Desasociando"
                    data-icon="inline-start"
                  />
                  Desasociando…
                </>
              ) : (
                "Desasociar obra"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export { DetalleExposicion }
