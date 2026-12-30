"use client"

import Link from "next/link"
import { useMemo, useRef, useState, type FormEvent } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import {
  CircleAlert,
  CircleXIcon,
  EyeIcon,
  Palette,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  SearchX,
} from "lucide-react"
import {
  TIPOS_EXPOSICION,
  compararExposicionesPorInicio,
} from "@/modules/catalogo/domain"
import {
  esquemaExposicion,
  type DatosExposicionFormulario,
  type ExposicionDTO,
} from "@/modules/catalogo/application"
import { DatePicker } from "@/components/date-picker"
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
import { ETIQUETAS_TIPO_EXPOSICION } from "@/lib/portal/etiquetas"
import { formatearPrecioBase, formatearRangoFechas } from "@/lib/portal/formato"
import type {
  ResultadoActualizarExposicionUI,
  ResultadoEliminarExposicionUI,
  ResultadoRegistroExposicionUI,
} from "./tipos"

type GestionExposicionesProps = {
  exposicionesIniciales: ExposicionDTO[]
  accionRegistrar: (datos: unknown) => Promise<ResultadoRegistroExposicionUI>
  accionActualizar: (
    datos: unknown,
  ) => Promise<ResultadoActualizarExposicionUI>
  accionEliminar: (id: unknown) => Promise<ResultadoEliminarExposicionUI>
}

type FormularioAbierto =
  | { modo: "crear" }
  | { modo: "editar"; exposicion: ExposicionDTO }

const CAMPOS_FORMULARIO = [
  "title",
  "type",
  "startDate",
  "endDate",
  "ticketPrice",
] as const

type CampoFormulario = (typeof CAMPOS_FORMULARIO)[number]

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

function FormularioExposicion({
  modo,
  exposicion,
  accionRegistrar,
  accionActualizar,
  onGuardado,
  onNoEncontrado,
  onCancelar,
}: {
  modo: "crear" | "editar"
  exposicion?: ExposicionDTO
  accionRegistrar: (datos: unknown) => Promise<ResultadoRegistroExposicionUI>
  accionActualizar: (
    datos: unknown,
  ) => Promise<ResultadoActualizarExposicionUI>
  onGuardado: (exposicion: ExposicionDTO, creado: boolean) => void
  onNoEncontrado: (exposicionId: number, mensaje: string) => void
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
    clearErrors,
    setValue,
    formState: { errors },
  } = useForm<DatosExposicionFormulario>({
    resolver: zodResolver(esquemaExposicion),
    defaultValues: {
      title: exposicion?.title ?? "",
      type: exposicion?.type ?? "permanent",
      startDate: exposicion?.startDate ?? "",
      endDate: exposicion?.endDate ?? "",
      ticketPrice: exposicion?.ticketPrice ?? 0,
    },
  })
  const tipo = useWatch({ control, name: "type" })

  function campoVisible(campo: CampoFormulario): boolean {
    if (campo === "startDate" || campo === "endDate") {
      return tipo === "temporary"
    }
    return true
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    void handleSubmit(
      async (datos) => {
        if (enviandoRef.current) return
        enviandoRef.current = true
        setEnviando(true)
        setErrorGeneral(null)
        const datosExposicion = {
          title: datos.title,
          type: datos.type,
          startDate:
            datos.type === "temporary" ? (datos.startDate ?? "") : "",
          endDate: datos.type === "temporary" ? (datos.endDate ?? "") : "",
          ticketPrice: datos.ticketPrice,
        }
        try {
          const resultado =
            modo === "crear"
              ? await accionRegistrar(datosExposicion)
              : await accionActualizar({
                  id: exposicion?.id,
                  ...datosExposicion,
                })

          if (!resultado.ok) {
            if (resultado.codigo === "validacion") {
              let primerCampoVisible: CampoFormulario | null = null
              for (const campo of CAMPOS_FORMULARIO) {
                const mensaje = resultado.errores[campo]
                if (!mensaje) continue
                setError(campo, { type: "server", message: mensaje })
                if (
                  campoVisible(campo) &&
                  primerCampoVisible === null
                ) {
                  primerCampoVisible = campo
                }
              }
              if (primerCampoVisible) {
                setFocus(primerCampoVisible)
              } else {
                setErrorGeneral(resultado.mensaje)
              }
              return
            }
            if (resultado.codigo === "duplicado") {
              setError(
                "title",
                { type: "server", message: resultado.mensaje },
                { shouldFocus: true },
              )
              return
            }
            if (resultado.codigo === "no_encontrado") {
              if (exposicion) {
                onNoEncontrado(exposicion.id, resultado.mensaje)
              } else {
                setErrorGeneral(resultado.mensaje)
              }
              return
            }
            setErrorGeneral(resultado.mensaje)
            return
          }
          onGuardado(resultado.exposicion, modo === "crear")
        } catch {
          setErrorGeneral(
            "No se pudo guardar la exposición. Inténtalo de nuevo.",
          )
        } finally {
          enviandoRef.current = false
          setEnviando(false)
        }
      },
      (errores) => {
        setErrorGeneral(null)
        const primerCampo = CAMPOS_FORMULARIO.find(
          (campo) => errores[campo] && campoVisible(campo),
        )
        if (primerCampo) setFocus(primerCampo)
      },
    )(evento)
  }

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-4">
      {errorGeneral && (
        <AlertaError id="exposicion-error-general" mensaje={errorGeneral} />
      )}

      <FormField
        id="exposicion-titulo"
        label="Título"
        description="Título oficial de la exposición. Máximo 200 caracteres."
        error={errors.title?.message}
        required
        disabled={enviando}
      >
        {(controlCampo) => (
          <Input
            {...controlCampo}
            {...register("title")}
            type="text"
            autoComplete="off"
            placeholder="Ej.: Luz y materia"
            maxLength={200}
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
                onValueChange={(valor) => {
                  field.onChange(valor)
                  if (valor === "permanent") {
                    setValue("startDate", "")
                    setValue("endDate", "")
                    clearErrors(["startDate", "endDate"])
                  }
                }}
                disabled={enviando}
                aria-invalid={errors.type ? true : undefined}
                aria-describedby={
                  errors.type ? "exposicion-tipo-error" : undefined
                }
                className="gap-2 sm:grid-cols-2"
              >
                {TIPOS_EXPOSICION.map((tipoOpcion) => (
                  <label
                    key={tipoOpcion}
                    className="flex cursor-pointer items-start gap-3 rounded-lg border border-input p-3 transition-colors hover:bg-muted/50 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50"
                  >
                    <RadioGroupItem value={tipoOpcion} className="mt-0.5" />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium">
                        {ETIQUETAS_TIPO_EXPOSICION[tipoOpcion]}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {tipoOpcion === "permanent"
                          ? "Sin fechas de inicio ni fin."
                          : "Con fecha de inicio y fecha de fin."}
                      </span>
                    </span>
                  </label>
                ))}
              </RadioGroup>
            )}
          />
          <FieldDescription>
            Una exposición permanente no tiene fechas; una temporal requiere
            fecha de inicio y de fin, con el fin posterior al inicio.
          </FieldDescription>
          {errors.type?.message && (
            <FieldError
              id="exposicion-tipo-error"
              className="flex items-center gap-1.5"
            >
              <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
              {errors.type.message}
            </FieldError>
          )}
        </Field>
      </FieldSet>

      {tipo === "temporary" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            control={control}
            name="startDate"
            render={({ field }) => (
              <DatePicker
                id="exposicion-fecha-inicio"
                label="Fecha de inicio"
                required
                disabled={enviando}
                value={field.value ?? ""}
                onChange={field.onChange}
                error={errors.startDate?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="endDate"
            render={({ field }) => (
              <DatePicker
                id="exposicion-fecha-fin"
                label="Fecha de fin"
                required
                disabled={enviando}
                value={field.value ?? ""}
                onChange={field.onChange}
                error={errors.endDate?.message}
              />
            )}
          />
        </div>
      )}

      <FormField
        id="exposicion-precio"
        label="Precio base (COP)"
        description="Precio de la entrada general. Usa 0 si la exposición es gratuita."
        error={errors.ticketPrice?.message}
        required
        disabled={enviando}
      >
        {(controlCampo) => (
          <Input
            {...controlCampo}
            {...register("ticketPrice", { valueAsNumber: true })}
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            placeholder="Ej.: 25000"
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
            "Guardar exposición"
          ) : (
            "Guardar cambios"
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

function GestionExposiciones({
  exposicionesIniciales,
  accionRegistrar,
  accionActualizar,
  accionEliminar,
}: GestionExposicionesProps) {
  const [exposiciones, setExposiciones] = useState<ExposicionDTO[]>(() =>
    [...exposicionesIniciales].sort(compararExposicionesPorInicio),
  )
  const [busqueda, setBusqueda] = useState("")
  const [formulario, setFormulario] = useState<FormularioAbierto | null>(null)
  const [exposicionACancelar, setExposicionACancelar] =
    useState<ExposicionDTO | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null)
  const eliminandoRef = useRef(false)

  const filtradas = useMemo(() => {
    const termino = normalizarTexto(busqueda)
    if (!termino) return exposiciones
    return exposiciones.filter((exposicion) =>
      normalizarTexto(exposicion.title).includes(termino),
    )
  }, [exposiciones, busqueda])

  const cerrarFormulario = () => setFormulario(null)

  const manejarGuardado = (exposicion: ExposicionDTO, creado: boolean) => {
    setExposiciones((actuales) =>
      (creado
        ? [...actuales, exposicion]
        : actuales.map((actual) =>
            actual.id === exposicion.id ? exposicion : actual,
          )
      ).sort(compararExposicionesPorInicio),
    )
    setFormulario(null)
    toast.success(
      creado
        ? `Se registró «${exposicion.title}».`
        : `Se actualizó «${exposicion.title}».`,
    )
  }

  const manejarNoEncontrado = (exposicionId: number, mensaje: string) => {
    setExposiciones((actuales) =>
      actuales.filter((exposicion) => exposicion.id !== exposicionId),
    )
    setFormulario(null)
    toast.error(mensaje)
  }

  const abrirCancelar = (exposicion: ExposicionDTO) => {
    setErrorEliminar(null)
    setExposicionACancelar(exposicion)
  }

  const cerrarCancelar = () => {
    if (eliminandoRef.current) return
    setExposicionACancelar(null)
    setErrorEliminar(null)
  }

  const confirmarCancelar = async () => {
    if (!exposicionACancelar || eliminandoRef.current) return
    const objetivo = exposicionACancelar
    eliminandoRef.current = true
    setEliminando(true)
    setErrorEliminar(null)
    try {
      const resultado = await accionEliminar(objetivo.id)
      if (!resultado.ok) {
        if (resultado.codigo === "no_encontrado") {
          setExposiciones((actuales) =>
            actuales.filter((exposicion) => exposicion.id !== objetivo.id),
          )
          setExposicionACancelar(null)
          toast.error(resultado.mensaje)
          return
        }
        setErrorEliminar(resultado.mensaje)
        return
      }
      setExposiciones((actuales) =>
        actuales.filter((exposicion) => exposicion.id !== objetivo.id),
      )
      setExposicionACancelar(null)
      toast.success(`Se canceló «${objetivo.title}».`)
    } catch {
      setErrorEliminar(
        "No se pudo cancelar la exposición. Inténtalo de nuevo.",
      )
    } finally {
      eliminandoRef.current = false
      setEliminando(false)
    }
  }

  const cantidad =
    filtradas.length === exposiciones.length
      ? `${exposiciones.length} ${
          exposiciones.length === 1 ? "exposición" : "exposiciones"
        }`
      : `${filtradas.length} de ${exposiciones.length} exposiciones`

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-full flex-col gap-1.5 sm:max-w-sm">
          <Label htmlFor="buscar-exposicion" className="sr-only">
            Buscar exposiciones
          </Label>
          <div className="relative">
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="buscar-exposicion"
              type="search"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Buscar por título"
              className="pl-8"
            />
          </div>
        </div>
        <Button
          type="button"
          onClick={() => setFormulario({ modo: "crear" })}
        >
          <PlusIcon aria-hidden="true" data-icon="inline-start" />
          Nueva exposición
        </Button>
      </div>

      <div className="flex items-center justify-between gap-2">
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {cantidad}
        </p>
      </div>

      <Card className="py-0">
        {exposiciones.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Palette aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Aún no hay exposiciones registradas</EmptyTitle>
              <EmptyDescription>
                Registra la primera exposición permanente o temporal del museo
                para mostrarla en el catálogo público.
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
                No hay exposiciones que coincidan con «{busqueda.trim()}».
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
              Exposiciones registradas ordenadas por fecha de inicio
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col" className="px-4">
                  Título
                </TableHead>
                <TableHead scope="col" className="px-4">
                  Tipo
                </TableHead>
                <TableHead scope="col" className="px-4">
                  Fechas
                </TableHead>
                <TableHead scope="col" className="px-4">
                  Precio
                </TableHead>
                <TableHead scope="col" className="px-4 text-right">
                  Acciones
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtradas.map((exposicion) => {
                const rangoFechas = formatearRangoFechas(exposicion)
                return (
                  <TableRow key={exposicion.id}>
                    <TableCell className="px-4 font-medium">
                      {exposicion.title}
                    </TableCell>
                    <TableCell className="px-4">
                      <Badge
                        variant={
                          exposicion.type === "permanent"
                            ? "outline"
                            : "secondary"
                        }
                      >
                        {ETIQUETAS_TIPO_EXPOSICION[exposicion.type]}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 text-muted-foreground">
                      {rangoFechas ?? "Sin fechas"}
                    </TableCell>
                    <TableCell className="px-4">
                      {formatearPrecioBase(exposicion.ticketPrice)}
                    </TableCell>
                    <TableCell className="px-4 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          render={
                            <Link
                              href={`/admin/exposiciones/${exposicion.id}`}
                            />
                          }
                          aria-label={`Ver detalle de ${exposicion.title}`}
                        >
                          <EyeIcon
                            aria-hidden="true"
                            data-icon="inline-start"
                          />
                          Detalle
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Editar ${exposicion.title}`}
                          onClick={() =>
                            setFormulario({ modo: "editar", exposicion })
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
                          aria-label={`Cancelar ${exposicion.title}`}
                          onClick={() => abrirCancelar(exposicion)}
                        >
                          <CircleXIcon
                            aria-hidden="true"
                            data-icon="inline-start"
                          />
                          Cancelar
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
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
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {formulario.modo === "crear"
                  ? "Nueva exposición"
                  : "Editar exposición"}
              </DialogTitle>
              <DialogDescription>
                {formulario.modo === "crear"
                  ? "Registra una exposición indicando su título, tipo, fechas y precio base."
                  : "Actualiza los datos de la exposición seleccionada."}
              </DialogDescription>
            </DialogHeader>
            <FormularioExposicion
              modo={formulario.modo}
              exposicion={
                formulario.modo === "editar"
                  ? formulario.exposicion
                  : undefined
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
        open={Boolean(exposicionACancelar)}
        onOpenChange={(abierto) => {
          if (!abierto) cerrarCancelar()
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar exposición</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Cancelar «{exposicionACancelar?.title}»? Esta acción no se puede
              deshacer. La exposición desaparecerá del catálogo público. Solo
              se permite si no tiene boletos ni convenios de préstamo
              asociados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {errorEliminar && <AlertaError mensaje={errorEliminar} />}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={eliminando}>
              Volver
            </AlertDialogCancel>
            <AlertDialogAction
              type="button"
              variant="destructive"
              onClick={confirmarCancelar}
              disabled={eliminando}
            >
              {eliminando ? (
                <>
                  <Spinner aria-label="Cancelando" data-icon="inline-start" />
                  Cancelando…
                </>
              ) : (
                "Cancelar exposición"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export { GestionExposiciones }
