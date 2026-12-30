"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useRef, useState, type FormEvent } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import {
  CalendarDays,
  CircleAlert,
  EyeIcon,
  FilterXIcon,
  Frame,
  Handshake,
  PlusIcon,
  SearchX,
} from "lucide-react"
import type { ExposicionDTO } from "@/modules/catalogo/application"
import {
  compararConveniosPorInicio,
  type FiltrosConvenios as FiltrosConveniosValor,
} from "@/modules/convenios/domain"
import {
  esquemaSolicitudPrestamo,
  type ConvenioListadoDTO,
  type DatosSolicitudPrestamoFormulario,
  type MuseoExternoDTO,
} from "@/modules/convenios/application"
import type { ObraResumenDTO } from "@/modules/inventario/application"
import { DatePicker } from "@/components/date-picker"
import { FormField } from "@/components/form-field"
import { formatearFecha } from "@/lib/portal/formato"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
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
  EmptyContent,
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import { FiltrosConvenios } from "./filtros-convenios"
import { InsigniaEstadoConvenio } from "./insignia-estado"
import type { ResultadoSolicitudPrestamoUI } from "./tipos"

type GestionConveniosProps = {
  conveniosIniciales: ConvenioListadoDTO[]
  museosExternos: MuseoExternoDTO[]
  exposicionesTemporales: ExposicionDTO[]
  obras: ObraResumenDTO[]
  accionSolicitar: (datos: unknown) => Promise<ResultadoSolicitudPrestamoUI>
  filtros?: FiltrosConveniosValor
  hayFiltros?: boolean
}

const CAMPOS_FORMULARIO = [
  "externalMuseumId",
  "exhibitionId",
  "startDate",
  "endDate",
  "artworkIds",
] as const

type CampoFormulario = (typeof CAMPOS_FORMULARIO)[number]

const VALORES_INICIALES: Partial<DatosSolicitudPrestamoFormulario> = {
  externalMuseumId: undefined,
  exhibitionId: undefined,
  startDate: "",
  endDate: "",
  artworkIds: [],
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

function FormularioSolicitud({
  museosExternos,
  exposicionesTemporales,
  obras,
  accionSolicitar,
  onGuardado,
  onCancelar,
}: {
  museosExternos: MuseoExternoDTO[]
  exposicionesTemporales: ExposicionDTO[]
  obras: ObraResumenDTO[]
  accionSolicitar: (datos: unknown) => Promise<ResultadoSolicitudPrestamoUI>
  onGuardado: (convenioId: number) => void
  onCancelar: () => void
}) {
  const [enviando, setEnviando] = useState(false)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const enviandoRef = useRef(false)
  const {
    control,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    setFocus,
    formState: { errors },
  } = useForm<DatosSolicitudPrestamoFormulario>({
    resolver: zodResolver(esquemaSolicitudPrestamo),
    defaultValues: VALORES_INICIALES,
  })

  const museoSeleccionadoId = useWatch({ control, name: "externalMuseumId" })
  const obrasElegibles = useMemo(() => {
    if (museoSeleccionadoId === undefined) return []
    return obras.filter(
      (obra) =>
        !obra.isOwned && obra.ownerMuseum?.id === museoSeleccionadoId,
    )
  }, [obras, museoSeleccionadoId])

  const itemsMuseo = museosExternos.map((museo) => ({
    value: String(museo.id),
    label: museo.name,
  }))
  const itemsExposicion = exposicionesTemporales.map((exposicion) => ({
    value: String(exposicion.id),
    label: exposicion.title,
  }))

  function enviar(evento: FormEvent<HTMLFormElement>) {
    void handleSubmit(
      async (datos) => {
        if (enviandoRef.current) return
        enviandoRef.current = true
        setEnviando(true)
        setErrorGeneral(null)
        try {
          const resultado = await accionSolicitar(datos)
          if (!resultado.ok) {
            toast.error(resultado.mensaje)
            if (resultado.codigo === "validacion") {
              let primerCampo: CampoFormulario | null = null
              for (const campo of CAMPOS_FORMULARIO) {
                const mensaje = resultado.errores[campo]
                if (!mensaje) continue
                setError(campo, { type: "server", message: mensaje })
                if (!primerCampo) primerCampo = campo
              }
              if (primerCampo) setFocus(primerCampo)
              else setErrorGeneral(resultado.mensaje)
              return
            }
            if (resultado.codigo === "duplicado") {
              setError(
                "exhibitionId",
                { type: "server", message: resultado.mensaje },
                { shouldFocus: true },
              )
              return
            }
            if (resultado.codigo === "museo_no_encontrado") {
              setError(
                "externalMuseumId",
                { type: "server", message: resultado.mensaje },
                { shouldFocus: true },
              )
              return
            }
            if (
              resultado.codigo === "exposicion_no_encontrada" ||
              resultado.codigo === "exposicion_no_temporal"
            ) {
              setError(
                "exhibitionId",
                { type: "server", message: resultado.mensaje },
                { shouldFocus: true },
              )
              return
            }
            if (
              resultado.codigo === "obras_no_encontradas" ||
              resultado.codigo === "obras_no_elegibles"
            ) {
              setError(
                "artworkIds",
                { type: "server", message: resultado.mensaje },
                { shouldFocus: true },
              )
              return
            }
            setErrorGeneral(resultado.mensaje)
            return
          }
          onGuardado(resultado.convenioId)
        } catch {
          const mensaje =
            "No se pudo registrar la solicitud de préstamo. Inténtalo de nuevo."
          setErrorGeneral(mensaje)
          toast.error(mensaje)
        } finally {
          enviandoRef.current = false
          setEnviando(false)
        }
      },
      (errores) => {
        setErrorGeneral(null)
        const primerCampo = CAMPOS_FORMULARIO.find((campo) => errores[campo])
        if (primerCampo) setFocus(primerCampo)
        toast.error("Revisa los datos de la solicitud de préstamo.")
      },
    )(evento)
  }

  const sinMuseos = museosExternos.length === 0
  const sinExposiciones = exposicionesTemporales.length === 0

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-4">
      {errorGeneral && (
        <AlertaError
          id="solicitud-prestamo-error-general"
          mensaje={errorGeneral}
        />
      )}

      <FormField
        id="solicitud-museo"
        label="Museo externo"
        description="Museo propietario de las obras que se solicitarán en préstamo."
        error={errors.externalMuseumId?.message}
        required
        disabled={enviando}
      >
        {(controlCampo) => (
          <Controller
            control={control}
            name="externalMuseumId"
            render={({ field }) => (
              <Select
                items={itemsMuseo}
                value={
                  field.value === undefined ? null : String(field.value)
                }
                onValueChange={(valor) => {
                  field.onChange(
                    valor === null || valor === ""
                      ? undefined
                      : Number(valor),
                  )
                  setValue("artworkIds", [], { shouldValidate: false })
                  clearErrors("artworkIds")
                }}
                disabled={enviando || sinMuseos}
              >
                <SelectTrigger
                  id={controlCampo.id}
                  aria-describedby={controlCampo["aria-describedby"]}
                  aria-invalid={controlCampo["aria-invalid"]}
                  className="w-full"
                >
                  <SelectValue placeholder="Selecciona un museo externo" />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false} side="bottom">
                  <SelectGroup>
                    {itemsMuseo.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          />
        )}
      </FormField>
      {sinMuseos && (
        <p className="text-sm text-muted-foreground">
          No hay museos externos registrados. Gestiona primero los{" "}
          <Link
            href="/admin/museos-externos"
            className="underline underline-offset-4 hover:text-foreground"
          >
            museos externos
          </Link>
          .
        </p>
      )}

      <FormField
        id="solicitud-exposicion"
        label="Exposición temporal"
        description="Solo las exposiciones temporales admiten convenios de préstamo."
        error={errors.exhibitionId?.message}
        required
        disabled={enviando}
      >
        {(controlCampo) => (
          <Controller
            control={control}
            name="exhibitionId"
            render={({ field }) => (
              <Select
                items={itemsExposicion}
                value={
                  field.value === undefined ? null : String(field.value)
                }
                onValueChange={(valor) => {
                  field.onChange(
                    valor === null || valor === ""
                      ? undefined
                      : Number(valor),
                  )
                }}
                disabled={enviando || sinExposiciones}
              >
                <SelectTrigger
                  id={controlCampo.id}
                  aria-describedby={controlCampo["aria-describedby"]}
                  aria-invalid={controlCampo["aria-invalid"]}
                  className="w-full"
                >
                  <SelectValue placeholder="Selecciona una exposición temporal" />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false} side="bottom">
                  <SelectGroup>
                    {itemsExposicion.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          />
        )}
      </FormField>
      {sinExposiciones && (
        <p className="text-sm text-muted-foreground">
          No hay exposiciones temporales disponibles. Gestiona primero las{" "}
          <Link
            href="/admin/exposiciones"
            className="underline underline-offset-4 hover:text-foreground"
          >
            exposiciones
          </Link>
          .
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          control={control}
          name="startDate"
          render={({ field }) => (
            <DatePicker
              id="solicitud-fecha-inicio"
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
              id="solicitud-fecha-fin"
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

      <FieldSet>
        <FieldLegend>
          Obras solicitadas
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        </FieldLegend>
        <Field data-invalid={errors.artworkIds ? true : undefined}>
          <Controller
            control={control}
            name="artworkIds"
            render={({ field }) => {
              const seleccionadas = field.value ?? []
              return (
                <div className="flex flex-col gap-3">
                  {museoSeleccionadoId === undefined ? (
                    <p className="text-sm text-muted-foreground">
                      Selecciona un museo externo para ver sus obras
                      prestadas.
                    </p>
                  ) : obrasElegibles.length === 0 ? (
                    <Empty>
                      <EmptyHeader>
                        <EmptyMedia variant="icon">
                          <Frame aria-hidden="true" />
                        </EmptyMedia>
                        <EmptyTitle>Sin obras elegibles</EmptyTitle>
                        <EmptyDescription>
                          El museo seleccionado no tiene obras prestadas
                          registradas en el inventario. Registra primero las{" "}
                          <Link
                            href="/admin/obras"
                            className="underline underline-offset-4 hover:text-foreground"
                          >
                            obras prestadas
                          </Link>
                          .
                        </EmptyDescription>
                      </EmptyHeader>
                    </Empty>
                  ) : (
                    <div className="flex max-h-60 flex-col gap-2 overflow-y-auto rounded-lg border p-3">
                      {obrasElegibles.map((obra) => {
                        const marcada = seleccionadas.includes(obra.id)
                        const idCheckbox = `solicitud-obra-${obra.id}`
                        return (
                          <label
                            key={obra.id}
                            htmlFor={idCheckbox}
                            className="flex cursor-pointer items-start gap-3 rounded-md p-1.5 hover:bg-muted/50"
                          >
                            <Checkbox
                              id={idCheckbox}
                              checked={marcada}
                              onCheckedChange={(valor) => {
                                const siguiente = valor
                                  ? [...seleccionadas, obra.id]
                                  : seleccionadas.filter(
                                      (id) => id !== obra.id,
                                    )
                                field.onChange(siguiente)
                                clearErrors("artworkIds")
                              }}
                              disabled={enviando}
                            />
                            <span className="flex flex-col gap-0.5">
                              <span className="text-sm font-medium">
                                {obra.name}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {obra.author}
                              </span>
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            }}
          />
          <FieldDescription>
            Solo se muestran las obras prestadas que pertenecen al museo
            externo seleccionado. Al cambiar de museo se limpia la selección.
          </FieldDescription>
          {errors.artworkIds?.message && (
            <FieldError
              id="solicitud-obras-error"
              className="flex items-center gap-1.5"
            >
              <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
              {errors.artworkIds.message}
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
          ) : (
            "Guardar solicitud"
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

function GestionConvenios({
  conveniosIniciales,
  museosExternos,
  exposicionesTemporales,
  obras,
  accionSolicitar,
  filtros = {},
  hayFiltros = false,
}: GestionConveniosProps) {
  const router = useRouter()
  const convenios = useMemo(
    () => [...conveniosIniciales].sort(compararConveniosPorInicio),
    [conveniosIniciales],
  )
  const [dialogoAbierto, setDialogoAbierto] = useState(false)

  const abrirSolicitud = () => setDialogoAbierto(true)
  const cerrarSolicitud = () => setDialogoAbierto(false)

  const manejarGuardado = (convenioId: number) => {
    setDialogoAbierto(false)
    toast.success("Se registró la solicitud de préstamo.")
    router.push(`/admin/convenios/${convenioId}`)
  }

  const cantidad =
    convenios.length === 1
      ? "1 convenio de préstamo"
      : `${convenios.length} convenios de préstamo`

  return (
    <div className="flex flex-col gap-4">
      <FiltrosConvenios
        filtros={filtros}
        hayFiltros={hayFiltros}
        museosExternos={museosExternos}
        exposicionesTemporales={exposicionesTemporales}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {cantidad}
        </p>
        <Button type="button" onClick={abrirSolicitud}>
          <PlusIcon aria-hidden="true" data-icon="inline-start" />
          Nueva solicitud
        </Button>
      </div>

      <Card className="py-0">
        {convenios.length === 0 ? (
          hayFiltros ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchX aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>
                  No encontramos convenios con estos filtros
                </EmptyTitle>
                <EmptyDescription>
                  Prueba con otro criterio de búsqueda o limpia los filtros
                  para ver todos los convenios de préstamo.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Link
                  href="/admin/convenios"
                  className={buttonVariants({ variant: "outline" })}
                >
                  <FilterXIcon aria-hidden="true" data-icon="inline-start" />
                  Limpiar filtros
                </Link>
              </EmptyContent>
            </Empty>
          ) : (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Handshake aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>Aún no hay convenios de préstamo</EmptyTitle>
                <EmptyDescription>
                  Solicita obras prestadas de un museo externo para una
                  exposición temporal del museo.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button type="button" onClick={abrirSolicitud}>
                  <PlusIcon aria-hidden="true" data-icon="inline-start" />
                  Crear primera solicitud
                </Button>
              </EmptyContent>
            </Empty>
          )
        ) : (
          <Table>
            <TableCaption className="sr-only">
              Convenios de préstamo ordenados por fecha de inicio
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col" className="px-4">
                  Convenio
                </TableHead>
                <TableHead scope="col" className="px-4">
                  Museo externo
                </TableHead>
                <TableHead scope="col" className="px-4">
                  Exposición
                </TableHead>
                <TableHead scope="col" className="px-4">
                  Fechas
                </TableHead>
                <TableHead scope="col" className="px-4">
                  Estado
                </TableHead>
                <TableHead scope="col" className="px-4 text-right">
                  Acciones
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {convenios.map((convenio) => (
                <TableRow key={convenio.id}>
                  <TableCell className="px-4 font-medium">
                    #{convenio.id}
                  </TableCell>
                  <TableCell className="px-4 whitespace-normal">
                    {convenio.externalMuseum.name}
                  </TableCell>
                  <TableCell className="px-4 whitespace-normal">
                    {convenio.exhibition.title}
                  </TableCell>
                  <TableCell className="px-4 whitespace-normal">
                    <span className="flex items-center gap-1.5">
                      <CalendarDays
                        aria-hidden="true"
                        className="size-3.5 text-muted-foreground"
                      />
                      {`${formatearFecha(convenio.startDate)} – ${formatearFecha(convenio.endDate)}`}
                    </span>
                  </TableCell>
                  <TableCell className="px-4">
                    <InsigniaEstadoConvenio estado={convenio.status} />
                  </TableCell>
                  <TableCell className="px-4 text-right">
                    <Link
                      href={`/admin/convenios/${convenio.id}`}
                      aria-label={`Ver detalle del convenio #${convenio.id}`}
                      className={buttonVariants({
                        variant: "ghost",
                        size: "sm",
                      })}
                    >
                      <EyeIcon aria-hidden="true" data-icon="inline-start" />
                      Ver detalle
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Dialog
        open={dialogoAbierto}
        onOpenChange={(abierto) => {
          if (!abierto) cerrarSolicitud()
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nueva solicitud de préstamo</DialogTitle>
            <DialogDescription>
              Crea un convenio en estado «Solicitado» con las obras prestadas
              del museo externo que se incorporarán a una exposición temporal.
            </DialogDescription>
          </DialogHeader>
          <FormularioSolicitud
            museosExternos={museosExternos}
            exposicionesTemporales={exposicionesTemporales}
            obras={obras}
            accionSolicitar={accionSolicitar}
            onGuardado={manejarGuardado}
            onCancelar={cerrarSolicitud}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}

export { GestionConvenios }
