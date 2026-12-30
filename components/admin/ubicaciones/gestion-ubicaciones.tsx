"use client"

import { useMemo, useRef, useState, type FormEvent } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import {
  CircleAlert,
  Eye,
  MapPin,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  SearchX,
  Trash2Icon,
} from "lucide-react"
import {
  ETIQUETAS_TIPO_UBICACION,
  TIPOS_UBICACION,
  compararUbicaciones,
  type TipoUbicacion,
} from "@/modules/inventario/domain"
import {
  esquemaUbicacion,
  type DatosUbicacionFormulario,
  type UbicacionDTO,
} from "@/modules/inventario/application"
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
import { Badge } from "@/components/ui/badge"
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
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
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
  ResultadoActualizarUbicacionUI,
  ResultadoEliminarUbicacionUI,
  ResultadoRegistroUbicacionUI,
} from "./tipos"

type GestionUbicacionesProps = {
  ubicacionesIniciales: UbicacionDTO[]
  soloLectura: boolean
  accionRegistrar: (datos: unknown) => Promise<ResultadoRegistroUbicacionUI>
  accionActualizar: (
    datos: unknown,
  ) => Promise<ResultadoActualizarUbicacionUI>
  accionEliminar: (id: unknown) => Promise<ResultadoEliminarUbicacionUI>
}

type FormularioAbierto =
  | { modo: "crear" }
  | { modo: "editar"; ubicacion: UbicacionDTO }

type FiltroTipo = "todos" | TipoUbicacion

function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .trim()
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

function FormularioUbicacion({
  modo,
  ubicacion,
  accionRegistrar,
  accionActualizar,
  onGuardado,
  onNoEncontrado,
  onCancelar,
}: {
  modo: "crear" | "editar"
  ubicacion?: UbicacionDTO
  accionRegistrar: (datos: unknown) => Promise<ResultadoRegistroUbicacionUI>
  accionActualizar: (
    datos: unknown,
  ) => Promise<ResultadoActualizarUbicacionUI>
  onGuardado: (ubicacion: UbicacionDTO, creado: boolean) => void
  onNoEncontrado: (ubicacionId: number, mensaje: string) => void
  onCancelar: () => void
}) {
  const [enviando, setEnviando] = useState(false)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const enviandoRef = useRef(false)
  const {
    register,
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<DatosUbicacionFormulario>({
    resolver: zodResolver(esquemaUbicacion),
    defaultValues: {
      name: ubicacion?.name ?? "",
      type: ubicacion?.type,
    },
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
              ? await accionRegistrar({ name: datos.name, type: datos.type })
              : await accionActualizar({
                  id: ubicacion?.id,
                  name: datos.name,
                  type: datos.type,
                })

          if (!resultado.ok) {
            if (resultado.codigo === "validacion") {
              if (resultado.errores.name) {
                setError(
                  "name",
                  { type: "server", message: resultado.errores.name },
                  { shouldFocus: true },
                )
              }
              if (resultado.errores.type) {
                setError("type", {
                  type: "server",
                  message: resultado.errores.type,
                })
              }
              if (!resultado.errores.name && !resultado.errores.type) {
                setErrorGeneral(resultado.mensaje)
              }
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
              if (ubicacion) onNoEncontrado(ubicacion.id, resultado.mensaje)
              else setErrorGeneral(resultado.mensaje)
              return
            }
            setErrorGeneral(resultado.mensaje)
            return
          }
          onGuardado(resultado.ubicacion, modo === "crear")
        } catch {
          setErrorGeneral(
            "No se pudo guardar la ubicación. Inténtalo de nuevo.",
          )
        } finally {
          enviandoRef.current = false
          setEnviando(false)
        }
      },
      (errores) => {
        setErrorGeneral(null)
        if (errores.name) setFocus("name")
      },
    )(evento)
  }

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-4">
      {errorGeneral && (
        <AlertaError id="ubicacion-error-general" mensaje={errorGeneral} />
      )}

      <FormField
        id="ubicacion-nombre"
        label="Nombre"
        description="Nombre de la sala o bóveda. Máximo 100 caracteres."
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
            placeholder="Ej.: Sala de exposiciones temporales"
            maxLength={100}
          />
        )}
      </FormField>

      <FieldSet>
        <FieldLegend>
          Tipo
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        </FieldLegend>
        <Field data-invalid={errors.type ? true : undefined}>
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <RadioGroup
                name={field.name}
                value={field.value ?? null}
                onValueChange={(valor) => field.onChange(valor)}
                disabled={enviando}
                aria-invalid={errors.type ? true : undefined}
                aria-describedby={
                  errors.type ? "ubicacion-tipo-error" : undefined
                }
                className="gap-2 sm:grid-cols-2"
              >
                {TIPOS_UBICACION.map((tipo) => (
                  <label
                    key={tipo}
                    className="flex cursor-pointer items-start gap-3 rounded-lg border border-input p-3 transition-colors hover:bg-muted/50 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50"
                  >
                    <RadioGroupItem value={tipo} className="mt-0.5" />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium">
                        {ETIQUETAS_TIPO_UBICACION[tipo]}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {tipo === "room"
                          ? "Sala de exhibición."
                          : "Bóveda de almacenamiento."}
                      </span>
                    </span>
                  </label>
                ))}
              </RadioGroup>
            )}
          />
          <FieldDescription>
            Una sala se usa para exhibición; una bóveda para resguardo.
          </FieldDescription>
          {errors.type?.message && (
            <FieldError
              id="ubicacion-tipo-error"
              className="flex items-center gap-1.5"
            >
              <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
              {errors.type.message}
            </FieldError>
          )}
        </Field>
      </FieldSet>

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
            "Guardar ubicación"
          ) : (
            "Guardar cambios"
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

function GestionUbicaciones({
  ubicacionesIniciales,
  soloLectura,
  accionRegistrar,
  accionActualizar,
  accionEliminar,
}: GestionUbicacionesProps) {
  const [ubicaciones, setUbicaciones] = useState<UbicacionDTO[]>(() =>
    [...ubicacionesIniciales].sort(compararUbicaciones),
  )
  const [busqueda, setBusqueda] = useState("")
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipo>("todos")
  const [formulario, setFormulario] = useState<FormularioAbierto | null>(null)
  const [ubicacionAEliminar, setUbicacionAEliminar] =
    useState<UbicacionDTO | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null)
  const eliminandoRef = useRef(false)

  const filtradas = useMemo(() => {
    const termino = normalizarTexto(busqueda)
    return ubicaciones.filter((ubicacion) => {
      if (filtroTipo !== "todos" && ubicacion.type !== filtroTipo) return false
      if (!termino) return true
      return normalizarTexto(ubicacion.name).includes(termino)
    })
  }, [ubicaciones, busqueda, filtroTipo])

  const cerrarFormulario = () => setFormulario(null)

  const manejarGuardado = (ubicacion: UbicacionDTO, creado: boolean) => {
    setUbicaciones((actuales) =>
      (creado
        ? [...actuales, ubicacion]
        : actuales.map((actual) =>
            actual.id === ubicacion.id ? ubicacion : actual,
          )
      ).sort(compararUbicaciones),
    )
    setFormulario(null)
    toast.success(
      creado
        ? `Se registró «${ubicacion.name}».`
        : `Se actualizó «${ubicacion.name}».`,
    )
  }

  const manejarNoEncontrado = (ubicacionId: number, mensaje: string) => {
    setUbicaciones((actuales) =>
      actuales.filter((ubicacion) => ubicacion.id !== ubicacionId),
    )
    setFormulario(null)
    toast.error(mensaje)
  }

  const abrirEliminar = (ubicacion: UbicacionDTO) => {
    setErrorEliminar(null)
    setUbicacionAEliminar(ubicacion)
  }

  const cerrarEliminar = () => {
    if (eliminandoRef.current) return
    setUbicacionAEliminar(null)
    setErrorEliminar(null)
  }

  const confirmarEliminar = async () => {
    if (!ubicacionAEliminar || eliminandoRef.current) return
    const objetivo = ubicacionAEliminar
    eliminandoRef.current = true
    setEliminando(true)
    setErrorEliminar(null)
    try {
      const resultado = await accionEliminar(objetivo.id)
      if (!resultado.ok) {
        if (resultado.codigo === "no_encontrado") {
          setUbicaciones((actuales) =>
            actuales.filter((ubicacion) => ubicacion.id !== objetivo.id),
          )
          setUbicacionAEliminar(null)
          toast.error(resultado.mensaje)
          return
        }
        setErrorEliminar(resultado.mensaje)
        return
      }
      setUbicaciones((actuales) =>
        actuales.filter((ubicacion) => ubicacion.id !== objetivo.id),
      )
      setUbicacionAEliminar(null)
      toast.success(`Se eliminó «${objetivo.name}».`)
    } catch {
      setErrorEliminar(
        "No se pudo eliminar la ubicación. Inténtalo de nuevo.",
      )
    } finally {
      eliminandoRef.current = false
      setEliminando(false)
    }
  }

  const cantidad =
    filtradas.length === ubicaciones.length
      ? `${ubicaciones.length} ${
          ubicaciones.length === 1 ? "ubicación" : "ubicaciones"
        }`
      : `${filtradas.length} de ${ubicaciones.length} ubicaciones`

  const limpiarFiltros = () => {
    setBusqueda("")
    setFiltroTipo("todos")
  }

  return (
    <div className="flex flex-col gap-4">
      {soloLectura && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground"
        >
          <Eye aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>
            <span className="font-medium text-foreground">
              Modo solo lectura.
            </span>{" "}
            Puedes consultar y filtrar las ubicaciones; solo un curador puede
            crearlas, editarlas o eliminarlas.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex w-full flex-col gap-1.5 sm:max-w-sm">
            <Label htmlFor="buscar-ubicacion" className="sr-only">
              Buscar ubicaciones
            </Label>
            <div className="relative">
              <SearchIcon
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="buscar-ubicacion"
                type="search"
                value={busqueda}
                onChange={(event) => setBusqueda(event.target.value)}
                placeholder="Buscar por nombre"
                className="pl-8"
              />
            </div>
          </div>
          <div
            role="group"
            aria-label="Filtrar por tipo"
            className="flex flex-wrap gap-1"
          >
            {(
              [
                { valor: "todos", etiqueta: "Todas" },
                { valor: "room", etiqueta: "Salas" },
                { valor: "vault", etiqueta: "Bóvedas" },
              ] as const
            ).map((opcion) => (
              <Button
                key={opcion.valor}
                type="button"
                size="sm"
                variant={filtroTipo === opcion.valor ? "default" : "outline"}
                aria-pressed={filtroTipo === opcion.valor}
                onClick={() => setFiltroTipo(opcion.valor)}
              >
                {opcion.etiqueta}
              </Button>
            ))}
          </div>
        </div>
        {!soloLectura && (
          <Button
            type="button"
            onClick={() => setFormulario({ modo: "crear" })}
          >
            <PlusIcon aria-hidden="true" data-icon="inline-start" />
            Nueva ubicación
          </Button>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {cantidad}
        </p>
      </div>

      <Card className="py-0">
        {ubicaciones.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MapPin aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Aún no hay ubicaciones registradas</EmptyTitle>
              <EmptyDescription>
                {soloLectura
                  ? "Cuando el museo registre salas de exhibición y bóvedas aparecerán aquí."
                  : "Registra salas de exhibición y bóvedas para organizar las obras del museo."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : filtradas.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchX aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Sin resultados</EmptyTitle>
              <EmptyDescription>
                No hay ubicaciones que coincidan con los filtros aplicados.
              </EmptyDescription>
            </EmptyHeader>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={limpiarFiltros}
            >
              Limpiar filtros
            </Button>
          </Empty>
        ) : (
          <Table>
            <TableCaption className="sr-only">
              Ubicaciones registradas ordenadas por nombre
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col" className="px-4">
                  Nombre
                </TableHead>
                <TableHead scope="col" className="px-4">
                  Tipo
                </TableHead>
                {!soloLectura && (
                  <TableHead scope="col" className="px-4 text-right">
                    Acciones
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtradas.map((ubicacion) => (
                <TableRow key={ubicacion.id}>
                  <TableCell className="px-4 font-medium">
                    {ubicacion.name}
                  </TableCell>
                  <TableCell className="px-4">
                    <Badge
                      variant={
                        ubicacion.type === "vault" ? "secondary" : "outline"
                      }
                    >
                      {ETIQUETAS_TIPO_UBICACION[ubicacion.type]}
                    </Badge>
                  </TableCell>
                  {!soloLectura && (
                    <TableCell className="px-4 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Editar ${ubicacion.name}`}
                          onClick={() =>
                            setFormulario({ modo: "editar", ubicacion })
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
                          aria-label={`Eliminar ${ubicacion.name}`}
                          onClick={() => abrirEliminar(ubicacion)}
                        >
                          <Trash2Icon
                            aria-hidden="true"
                            data-icon="inline-start"
                          />
                          Eliminar
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {!soloLectura && formulario && (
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
                  ? "Nueva ubicación"
                  : "Editar ubicación"}
              </DialogTitle>
              <DialogDescription>
                {formulario.modo === "crear"
                  ? "Registra una sala de exhibición o bóveda indicando su nombre y tipo."
                  : "Actualiza el nombre o el tipo de la ubicación seleccionada."}
              </DialogDescription>
            </DialogHeader>
            <FormularioUbicacion
              modo={formulario.modo}
              ubicacion={
                formulario.modo === "editar" ? formulario.ubicacion : undefined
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

      {!soloLectura && (
        <AlertDialog
          open={Boolean(ubicacionAEliminar)}
          onOpenChange={(abierto) => {
            if (!abierto) cerrarEliminar()
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Eliminar ubicación</AlertDialogTitle>
              <AlertDialogDescription>
                ¿Eliminar «{ubicacionAEliminar?.name}»? Esta acción no se puede
                deshacer. Solo se permite si ninguna obra está asignada a esta
                ubicación.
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
      )}
    </div>
  )
}

export { GestionUbicaciones }
