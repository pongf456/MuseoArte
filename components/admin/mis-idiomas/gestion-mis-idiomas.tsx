"use client"

import { useState } from "react"
import { CircleAlert, Languages, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import type {
  DatosIdiomasGuiaDTO,
  IdiomaDTO,
} from "@/modules/guias/application"
import { etiquetaIdioma } from "@/modules/guias/domain"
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
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import type {
  ResultadoAgregarIdiomaUI,
  ResultadoEliminarIdiomaUI,
} from "./tipos"

type GestionMisIdiomasProps = {
  datosIniciales: DatosIdiomasGuiaDTO
  accionAgregar: (datos: unknown) => Promise<ResultadoAgregarIdiomaUI>
  accionEliminar: (datos: unknown) => Promise<ResultadoEliminarIdiomaUI>
}

function ordenarIdiomas(idiomas: readonly IdiomaDTO[]): IdiomaDTO[] {
  return [...idiomas].sort(
    (a, b) => a.tag.localeCompare(b.tag, "es") || a.id - b.id,
  )
}

function GestionMisIdiomas({
  datosIniciales,
  accionAgregar,
  accionEliminar,
}: GestionMisIdiomasProps) {
  const [idiomas, setIdiomas] = useState<IdiomaDTO[]>(() =>
    ordenarIdiomas(datosIniciales.idiomas),
  )
  const [disponibles, setDisponibles] = useState<IdiomaDTO[]>(() =>
    ordenarIdiomas(datosIniciales.disponibles),
  )
  const [agregandoId, setAgregandoId] = useState<number | null>(null)
  const [errorAgregar, setErrorAgregar] = useState<string | null>(null)
  const [idiomaAEliminar, setIdiomaAEliminar] = useState<IdiomaDTO | null>(
    null,
  )
  const [eliminando, setEliminando] = useState(false)
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null)

  if (!datosIniciales.guia) {
    return (
      <Card role="alert">
        <CardHeader>
          <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <CircleAlert aria-hidden="true" className="size-5" />
          </span>
          <CardTitle>Tu usuario no está registrado como guía</CardTitle>
          <CardDescription>
            Tu cuenta tiene el rol Guía, pero aún no está vinculada a un
            registro de guía. Pide a un operador que registre tu usuario como
            guía desde /admin/guias para poder gestionar tus idiomas de
            trabajo.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const agregarIdioma = async (idioma: IdiomaDTO) => {
    if (agregandoId !== null) return
    setAgregandoId(idioma.id)
    setErrorAgregar(null)
    try {
      const resultado = await accionAgregar({ languageId: idioma.id })
      if (!resultado.ok) {
        setErrorAgregar(
          resultado.codigo === "validacion"
            ? (resultado.errores.languageId ?? resultado.mensaje)
            : resultado.mensaje,
        )
        return
      }
      const agregado = resultado.idioma
      setIdiomas((actuales) =>
        ordenarIdiomas([
          ...actuales.filter((actual) => actual.id !== agregado.id),
          agregado,
        ]),
      )
      setDisponibles((actuales) =>
        actuales.filter((actual) => actual.id !== agregado.id),
      )
      toast.success(`Se agregó ${etiquetaIdioma(agregado.tag)} a tus idiomas.`)
    } catch {
      setErrorAgregar(
        "No se pudo agregar el idioma. Inténtalo de nuevo.",
      )
    } finally {
      setAgregandoId(null)
    }
  }

  const cerrarDialogo = () => {
    if (eliminando) return
    setIdiomaAEliminar(null)
    setErrorEliminar(null)
  }

  const confirmarEliminar = async () => {
    if (!idiomaAEliminar || eliminando) return
    const idioma = idiomaAEliminar
    setEliminando(true)
    setErrorEliminar(null)
    try {
      const resultado = await accionEliminar({ languageId: idioma.id })
      if (!resultado.ok) {
        setErrorEliminar(
          resultado.codigo === "validacion"
            ? (resultado.errores.languageId ?? resultado.mensaje)
            : resultado.mensaje,
        )
        return
      }
      setIdiomas((actuales) =>
        actuales.filter((actual) => actual.id !== idioma.id),
      )
      setDisponibles((actuales) =>
        ordenarIdiomas([
          ...actuales.filter((actual) => actual.id !== idioma.id),
          idioma,
        ]),
      )
      setIdiomaAEliminar(null)
      toast.success(
        `Se quitó ${etiquetaIdioma(idioma.tag)} de tus idiomas de trabajo.`,
      )
    } catch {
      setErrorEliminar(
        "No se pudo eliminar el idioma. Inténtalo de nuevo.",
      )
    } finally {
      setEliminando(false)
    }
  }

  const etiquetaEliminar = idiomaAEliminar
    ? etiquetaIdioma(idiomaAEliminar.tag)
    : ""

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Card className="py-0">
        <CardHeader className="border-b">
          <CardTitle>Idiomas de trabajo</CardTitle>
          <CardDescription>
            {datosIniciales.guia.names} {datosIniciales.guia.surnames}: estos
            son los idiomas en los que puedes atender visitas guiadas.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {idiomas.length === 0 ? (
            <Empty className="border-0 p-6">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Languages aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>Aún no tienes idiomas de trabajo</EmptyTitle>
                <EmptyDescription>
                  Elige un idioma disponible del catálogo para añadirlo a tu
                  perfil. Solo los idiomas añadidos se ofrecerán en las
                  visitas guiadas que atiendas.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul aria-label="Idiomas de trabajo" className="divide-y">
              {idiomas.map((idioma) => {
                const etiqueta = etiquetaIdioma(idioma.tag)
                return (
                  <li
                    key={idioma.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{etiqueta}</span>
                      <Badge variant="secondary">{idioma.tag}</Badge>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Quitar ${etiqueta}`}
                      onClick={() => {
                        setErrorEliminar(null)
                        setIdiomaAEliminar(idioma)
                      }}
                    >
                      <Trash2 aria-hidden="true" data-icon="inline-start" />
                      Quitar
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="py-0">
        <CardHeader className="border-b">
          <CardTitle>Añadir idioma</CardTitle>
          <CardDescription>
            Selecciona un idioma del catálogo que aún no esté asignado a tu
            perfil.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 p-4">
          {errorAgregar && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              <CircleAlert
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <span>{errorAgregar}</span>
            </div>
          )}

          {disponibles.length === 0 ? (
            <Empty className="border-0 p-2">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Languages aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>No hay más idiomas disponibles</EmptyTitle>
                <EmptyDescription>
                  {idiomas.length === 0
                    ? "El catálogo de idiomas está vacío. Un operador debe cargar los idiomas del museo."
                    : "Ya tienes asignados todos los idiomas del catálogo."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul aria-label="Idiomas disponibles" className="flex flex-col gap-2">
              {disponibles.map((idioma) => {
                const etiqueta = etiquetaIdioma(idioma.tag)
                const agregando = agregandoId === idioma.id
                return (
                  <li
                    key={idioma.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-input px-3 py-2"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{etiqueta}</span>
                      <Badge variant="outline">{idioma.tag}</Badge>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Agregar ${etiqueta}`}
                      disabled={agregandoId !== null}
                      onClick={() => agregarIdioma(idioma)}
                    >
                      {agregando ? (
                        <>
                          <Spinner
                            aria-label="Agregando"
                            data-icon="inline-start"
                          />
                          Agregando…
                        </>
                      ) : (
                        <>
                          <Plus aria-hidden="true" data-icon="inline-start" />
                          Agregar
                        </>
                      )}
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {idiomaAEliminar && (
        <AlertDialog
          open
          onOpenChange={(nuevoAbierto) => {
            if (!nuevoAbierto) cerrarDialogo()
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Quitar idioma</AlertDialogTitle>
              <AlertDialogDescription>
                ¿Quitar {etiquetaEliminar} de tus idiomas de trabajo? Dejarás
                de estar disponible para visitas en este idioma. Las visitas y
                reservas existentes no se modifican.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {errorEliminar && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                <CircleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>{errorEliminar}</span>
              </div>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={eliminando}>
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                type="button"
                variant="destructive"
                onClick={confirmarEliminar}
                disabled={eliminando}
              >
                {eliminando ? (
                  <>
                    <Spinner aria-label="Quitando" data-icon="inline-start" />
                    Quitando…
                  </>
                ) : (
                  "Quitar idioma"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  )
}

export { GestionMisIdiomas }
