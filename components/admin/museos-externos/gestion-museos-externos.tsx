"use client"

import { useMemo, useRef, useState, type FormEvent } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import {
  CircleAlert,
  Landmark,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  SearchX,
  Trash2Icon,
} from "lucide-react"
import { compararMuseosExternos } from "@/modules/convenios/domain"
import {
  esquemaMuseoExterno,
  type DatosMuseoExternoFormulario,
  type MuseoExternoDTO,
} from "@/modules/convenios/application"
import { FormField } from "@/components/form-field"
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
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
  ResultadoActualizarMuseoExternoUI,
  ResultadoEliminarMuseoExternoUI,
  ResultadoRegistroMuseoExternoUI,
} from "./tipos"

type GestionMuseosExternosProps = {
  museosIniciales: MuseoExternoDTO[]
  accionRegistrar: (datos: unknown) => Promise<ResultadoRegistroMuseoExternoUI>
  accionActualizar: (
    datos: unknown,
  ) => Promise<ResultadoActualizarMuseoExternoUI>
  accionEliminar: (id: unknown) => Promise<ResultadoEliminarMuseoExternoUI>
}

type FormularioAbierto =
  | { modo: "crear" }
  | { modo: "editar"; museo: MuseoExternoDTO }

function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .trim()
}

function AlertaError({
  id,
  mensaje,
}: {
  id?: string
  mensaje: string
}) {
  return (
    <div
      id={id}
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      <CircleAlert
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0"
      />
      <span>{mensaje}</span>
    </div>
  )
}

function FormularioMuseo({
  modo,
  museo,
  accionRegistrar,
  accionActualizar,
  onGuardado,
  onNoEncontrado,
  onCancelar,
}: {
  modo: "crear" | "editar"
  museo?: MuseoExternoDTO
  accionRegistrar: (datos: unknown) => Promise<ResultadoRegistroMuseoExternoUI>
  accionActualizar: (
    datos: unknown,
  ) => Promise<ResultadoActualizarMuseoExternoUI>
  onGuardado: (museo: MuseoExternoDTO, creado: boolean) => void
  onNoEncontrado: (museoId: number, mensaje: string) => void
  onCancelar: () => void
}) {
  const [enviando, setEnviando] = useState(false)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const enviandoRef = useRef(false)
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<DatosMuseoExternoFormulario>({
    resolver: zodResolver(esquemaMuseoExterno),
    defaultValues: { name: museo?.name ?? "" },
  })

  function enviar(evento: FormEvent<HTMLFormElement>) {
    void handleSubmit(
      async (datos) => {
        if (enviandoRef.current) return
        enviandoRef.current = true
        setEnviando(true)
        setErrorGeneral(null)
        try {
          const resultado =
            modo === "crear"
              ? await accionRegistrar(datos)
              : await accionActualizar({ id: museo?.id, name: datos.name })

          if (!resultado.ok) {
            if (resultado.codigo === "validacion") {
              setError(
                "name",
                {
                  type: "server",
                  message: resultado.errores.name ?? resultado.mensaje,
                },
                { shouldFocus: true },
              )
              return
            }
            if (resultado.codigo === "duplicado") {
              setError(
                "name",
                { type: "server", message: resultado.mensaje },
                { shouldFocus: true },
              )
              return
            }
            if (resultado.codigo === "no_encontrado") {
              if (museo) onNoEncontrado(museo.id, resultado.mensaje)
              else setErrorGeneral(resultado.mensaje)
              return
            }
            setErrorGeneral(resultado.mensaje)
            return
          }
          onGuardado(resultado.museo, modo === "crear")
        } catch {
          setErrorGeneral(
            "No se pudo guardar el museo externo. Inténtalo de nuevo.",
          )
        } finally {
          enviandoRef.current = false
          setEnviando(false)
        }
      },
      () => {
        setErrorGeneral(null)
        setFocus("name")
      },
    )(evento)
  }

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-4">
      {errorGeneral && (
        <AlertaError id="museo-error-general" mensaje={errorGeneral} />
      )}

      <FormField
        id="museo-nombre"
        label="Nombre"
        description="Nombre oficial del museo externo. Máximo 150 caracteres."
        error={errors.name?.message}
        required
        disabled={enviando}
      >
        {(control) => (
          <Input
            {...control}
            {...register("name")}
            type="text"
            autoComplete="off"
            placeholder="Ej.: Museo Nacional de Bellas Artes"
            maxLength={150}
          />
        )}
      </FormField>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onCancelar}
          disabled={enviando}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={enviando}>
          {enviando ? (
            <>
              <Spinner aria-label="Guardando" data-icon="inline-start" />
              Guardando…
            </>
          ) : modo === "crear" ? (
            "Guardar museo"
          ) : (
            "Guardar cambios"
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

function GestionMuseosExternos({
  museosIniciales,
  accionRegistrar,
  accionActualizar,
  accionEliminar,
}: GestionMuseosExternosProps) {
  const [museos, setMuseos] = useState<MuseoExternoDTO[]>(() =>
    [...museosIniciales].sort(compararMuseosExternos),
  )
  const [busqueda, setBusqueda] = useState("")
  const [formulario, setFormulario] = useState<FormularioAbierto | null>(null)
  const [museoAEliminar, setMuseoAEliminar] =
    useState<MuseoExternoDTO | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null)
  const eliminandoRef = useRef(false)

  const filtrados = useMemo(() => {
    const termino = normalizarTexto(busqueda)
    if (!termino) return museos
    return museos.filter((museo) =>
      normalizarTexto(museo.name).includes(termino),
    )
  }, [museos, busqueda])

  const abrirFormulario = (abierto: FormularioAbierto) => {
    setFormulario(abierto)
  }

  const cerrarFormulario = () => setFormulario(null)

  const manejarGuardado = (museo: MuseoExternoDTO, creado: boolean) => {
    setMuseos((actuales) =>
      (creado
        ? [...actuales, museo]
        : actuales.map((actual) =>
            actual.id === museo.id ? museo : actual,
          )
      ).sort(compararMuseosExternos),
    )
    setFormulario(null)
    toast.success(
      creado
        ? `Se registró «${museo.name}».`
        : `Se actualizó «${museo.name}».`,
    )
  }

  const manejarNoEncontrado = (museoId: number, mensaje: string) => {
    setMuseos((actuales) => actuales.filter((museo) => museo.id !== museoId))
    setFormulario(null)
    toast.error(mensaje)
  }

  const abrirEliminar = (museo: MuseoExternoDTO) => {
    setErrorEliminar(null)
    setMuseoAEliminar(museo)
  }

  const cerrarEliminar = () => {
    if (eliminandoRef.current) return
    setMuseoAEliminar(null)
    setErrorEliminar(null)
  }

  const confirmarEliminar = async () => {
    if (!museoAEliminar || eliminandoRef.current) return
    const objetivo = museoAEliminar
    eliminandoRef.current = true
    setEliminando(true)
    setErrorEliminar(null)
    try {
      const resultado = await accionEliminar(objetivo.id)
      if (!resultado.ok) {
        if (resultado.codigo === "no_encontrado") {
          setMuseos((actuales) =>
            actuales.filter((museo) => museo.id !== objetivo.id),
          )
          setMuseoAEliminar(null)
          toast.error(resultado.mensaje)
          return
        }
        setErrorEliminar(resultado.mensaje)
        return
      }
      setMuseos((actuales) =>
        actuales.filter((museo) => museo.id !== objetivo.id),
      )
      setMuseoAEliminar(null)
      toast.success(`Se eliminó «${objetivo.name}».`)
    } catch {
      setErrorEliminar(
        "No se pudo eliminar el museo externo. Inténtalo de nuevo.",
      )
    } finally {
      eliminandoRef.current = false
      setEliminando(false)
    }
  }

  const cantidad =
    filtrados.length === museos.length
      ? `${museos.length} ${
          museos.length === 1 ? "museo externo" : "museos externos"
        }`
      : `${filtrados.length} de ${museos.length} museos externos`

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-full flex-col gap-1.5 sm:max-w-sm">
          <Label htmlFor="buscar-museo" className="sr-only">
            Buscar museos externos
          </Label>
          <div className="relative">
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="buscar-museo"
              type="search"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Buscar por nombre"
              className="pl-8"
            />
          </div>
        </div>
        <Button
          type="button"
          onClick={() => abrirFormulario({ modo: "crear" })}
        >
          <PlusIcon aria-hidden="true" data-icon="inline-start" />
          Nuevo
        </Button>
      </div>

      <div className="flex items-center justify-between gap-2">
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {cantidad}
        </p>
      </div>

      <Card className="py-0">
        {museos.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Landmark aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Aún no hay museos externos registrados</EmptyTitle>
              <EmptyDescription>
                Registra el primer museo externo para asociarlo a obras y
                convenios de préstamo.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : filtrados.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchX aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Sin resultados</EmptyTitle>
              <EmptyDescription>
                No hay museos externos que coincidan con «{busqueda.trim()}».
              </EmptyDescription>
            </EmptyHeader>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setBusqueda("")}
            >
              Limpiar búsqueda
            </Button>
          </Empty>
        ) : (
          <Table>
            <TableCaption className="sr-only">
              Museos externos registrados ordenados por nombre
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col" className="px-4">
                  Nombre
                </TableHead>
                <TableHead scope="col" className="px-4 text-right">
                  Acciones
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtrados.map((museo) => (
                <TableRow key={museo.id}>
                  <TableCell className="px-4 font-medium">
                    {museo.name}
                  </TableCell>
                  <TableCell className="px-4 text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Editar ${museo.name}`}
                        onClick={() =>
                          abrirFormulario({ modo: "editar", museo })
                        }
                      >
                        <PencilIcon
                          aria-hidden="true"
                          data-icon="inline-start"
                        />
                        Editar
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        aria-label={`Eliminar ${museo.name}`}
                        onClick={() => abrirEliminar(museo)}
                      >
                        <Trash2Icon
                          aria-hidden="true"
                          data-icon="inline-start"
                        />
                        Eliminar
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {formulario && (
        <Dialog
          open
          onOpenChange={(abierto) => {
            if (!abierto) cerrarFormulario()
          }}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {formulario.modo === "crear"
                  ? "Nuevo museo externo"
                  : "Editar museo externo"}
              </DialogTitle>
              <DialogDescription>
                {formulario.modo === "crear"
                  ? "Registra el nombre del museo con el que se asociarán obras y convenios de préstamo."
                  : "Actualiza el nombre del museo externo seleccionado."}
              </DialogDescription>
            </DialogHeader>
            <FormularioMuseo
              modo={formulario.modo}
              museo={
                formulario.modo === "editar" ? formulario.museo : undefined
              }
              accionRegistrar={accionRegistrar}
              accionActualizar={accionActualizar}
              onGuardado={manejarGuardado}
              onNoEncontrado={manejarNoEncontrado}
              onCancelar={cerrarFormulario}
            />
          </DialogContent>
        </Dialog>
      )}

      <AlertDialog
        open={Boolean(museoAEliminar)}
        onOpenChange={(abierto) => {
          if (!abierto) cerrarEliminar()
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar museo externo</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Eliminar «{museoAEliminar?.name}»? Esta acción no se puede
              deshacer. Solo se permite si ninguna obra ni convenio de préstamo
              lo referencia.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {errorEliminar && <AlertaError mensaje={errorEliminar} />}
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
                  <Spinner aria-label="Eliminando" data-icon="inline-start" />
                  Eliminando…
                </>
              ) : (
                "Eliminar"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export { GestionMuseosExternos }
