"use client"

import { useState, type FormEvent } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  CircleAlert,
  CircleCheck,
  Languages,
  UserPlus,
  Users,
} from "lucide-react"
import {
  esquemaRegistroGuia,
  type DatosGestionGuiasDTO,
  type GuiaDTO,
  type IdiomaDTO,
  type RegistroGuiaFormulario,
} from "@/modules/guias/application"
import { compararGuias, etiquetaIdioma } from "@/modules/guias/domain"
import { FormField } from "@/components/form-field"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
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
import type {
  ResultadoAsignacionIdiomasUI,
  ResultadoRegistroGuiaUI,
} from "./tipos"

type GestionGuiasProps = {
  datosIniciales: DatosGestionGuiasDTO
  accionRegistrar: (datos: unknown) => Promise<ResultadoRegistroGuiaUI>
  accionAsignarIdiomas: (
    datos: unknown,
  ) => Promise<ResultadoAsignacionIdiomasUI>
}

const VALORES_INICIALES: Partial<RegistroGuiaFormulario> = {
  names: "",
  surnames: "",
  userId: undefined,
}

function FichaGuia({
  guia,
  idiomasCatalogo,
  accionAsignarIdiomas,
  onActualizar,
}: {
  guia: GuiaDTO
  idiomasCatalogo: IdiomaDTO[]
  accionAsignarIdiomas: (
    datos: unknown,
  ) => Promise<ResultadoAsignacionIdiomasUI>
  onActualizar: (guia: GuiaDTO) => void
}) {
  const [seleccionados, setSeleccionados] = useState<number[]>([])
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [exito, setExito] = useState<string | null>(null)

  const asignados = new Set(guia.idiomas.map((idioma) => idioma.id))
  const disponibles = idiomasCatalogo.filter(
    (idioma) => !asignados.has(idioma.id),
  )

  const alternarIdioma = (languageId: number, marcado: boolean) => {
    setSeleccionados((actuales) =>
      marcado
        ? actuales.includes(languageId)
          ? actuales
          : [...actuales, languageId]
        : actuales.filter((id) => id !== languageId),
    )
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (enviando) return
    if (seleccionados.length === 0) {
      setExito(null)
      setError("Selecciona al menos un idioma para asignar.")
      return
    }
    setEnviando(true)
    setError(null)
    setExito(null)
    try {
      const resultado = await accionAsignarIdiomas({
        guideId: guia.id,
        languageIds: seleccionados,
      })
      if (!resultado.ok) {
        setError(
          resultado.codigo === "validacion"
            ? (resultado.errores.languageIds ?? resultado.mensaje)
            : resultado.mensaje,
        )
        return
      }
      onActualizar(resultado.guia)
      setSeleccionados([])
      setExito(
        `Se asignaron los idiomas a ${resultado.guia.names} ${resultado.guia.surnames}.`,
      )
    } catch {
      setError("No se pudieron asignar los idiomas. Inténtalo de nuevo.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <li>
      <Card size="sm">
        <CardHeader>
          <CardTitle className="font-heading text-lg font-medium">
            {guia.names} {guia.surnames}
          </CardTitle>
          <CardDescription className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{guia.usuarioEmail}</span>
            <span aria-hidden="true">·</span>
            <span>{guia.usuarioNombre}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-medium text-muted-foreground">
              Idiomas asignados
            </p>
            {guia.idiomas.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Sin idiomas asignados
              </p>
            ) : (
              <ul
                aria-label={`Idiomas asignados a ${guia.names} ${guia.surnames}`}
                className="flex flex-wrap gap-1.5"
              >
                {guia.idiomas.map((idioma) => (
                  <li key={idioma.id}>
                    <Badge variant="secondary">
                      {etiquetaIdioma(idioma.tag)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {exito && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm text-success"
            >
              <CircleCheck
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <span>{exito}</span>
            </div>
          )}

          {error && (
            <div
              id={`guia-${guia.id}-error`}
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              <CircleAlert
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <span>{error}</span>
            </div>
          )}

          {idiomasCatalogo.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay idiomas en el catálogo para asignar.
            </p>
          ) : disponibles.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Ya tiene todos los idiomas del catálogo asignados.
            </p>
          ) : (
            <form
              noValidate
              onSubmit={onSubmit}
              className="flex flex-col gap-3"
            >
              <FieldSet
                aria-describedby={error ? `guia-${guia.id}-error` : undefined}
              >
                <FieldLegend variant="label" className="mb-1.5 text-sm">
                  Asignar idiomas
                </FieldLegend>
                <div className="flex flex-wrap gap-2">
                  {disponibles.map((idioma) => {
                    const id = `guia-${guia.id}-idioma-${idioma.id}`
                    const etiqueta = etiquetaIdioma(idioma.tag)
                    return (
                      <div
                        key={idioma.id}
                        className="flex items-center gap-2 rounded-lg border border-input px-3 py-2"
                      >
                        <Checkbox
                          id={id}
                          aria-labelledby={`${id}-label`}
                          checked={seleccionados.includes(idioma.id)}
                          disabled={enviando}
                          onCheckedChange={(marcado) =>
                            alternarIdioma(idioma.id, marcado)
                          }
                        />
                        <Label
                          htmlFor={id}
                          id={`${id}-label`}
                          className="cursor-pointer font-normal"
                        >
                          {etiqueta}
                        </Label>
                      </div>
                    )
                  })}
                </div>
              </FieldSet>
              <Button
                type="submit"
                size="sm"
                variant="outline"
                className="w-fit"
                disabled={enviando}
              >
                <Languages aria-hidden="true" data-icon="inline-start" />
                {enviando ? "Asignando…" : "Asignar idiomas"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </li>
  )
}

function GestionGuias({
  datosIniciales,
  accionRegistrar,
  accionAsignarIdiomas,
}: GestionGuiasProps) {
  const [guias, setGuias] = useState<GuiaDTO[]>(() =>
    [...datosIniciales.guias].sort(compararGuias),
  )
  const [usuariosCandidatos, setUsuariosCandidatos] = useState(
    datosIniciales.usuariosCandidatos,
  )
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const [mensajeExito, setMensajeExito] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors },
  } = useForm<RegistroGuiaFormulario>({
    resolver: zodResolver(esquemaRegistroGuia),
    defaultValues: VALORES_INICIALES,
  })

  const onSubmit = handleSubmit(
    async (datos) => {
      if (enviando) return
      setEnviando(true)
      setErrorServidor(null)
      setMensajeExito(null)
      try {
        const resultado = await accionRegistrar(datos)
        if (!resultado.ok) {
          if (resultado.codigo === "validacion") {
            if (resultado.errores.userId) {
              setError("userId", {
                type: "server",
                message: resultado.errores.userId,
              })
            }
            if (resultado.errores.names) {
              setError("names", {
                type: "server",
                message: resultado.errores.names,
              })
            }
            if (resultado.errores.surnames) {
              setError("surnames", {
                type: "server",
                message: resultado.errores.surnames,
              })
            }
          }
          setErrorServidor(resultado.mensaje)
          return
        }
        setGuias((actuales) =>
          [...actuales, resultado.guia].sort(compararGuias),
        )
        setUsuariosCandidatos((actuales) =>
          actuales.filter((usuario) => usuario.id !== resultado.guia.userId),
        )
        setMensajeExito(
          `Se registró a ${resultado.guia.names} ${resultado.guia.surnames} como guía.`,
        )
        reset(VALORES_INICIALES)
      } catch {
        setErrorServidor(
          "No se pudo registrar el guía. Inténtalo de nuevo.",
        )
      } finally {
        setEnviando(false)
      }
    },
    () => {
      setErrorServidor(null)
      setMensajeExito(null)
    },
  )

  const actualizarGuia = (guiaActualizada: GuiaDTO) => {
    setGuias((actuales) =>
      actuales
        .map((guia) =>
          guia.id === guiaActualizada.id ? guiaActualizada : guia,
        )
        .sort(compararGuias),
    )
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>Registrar guía</CardTitle>
          <CardDescription>
            Vincula un usuario activo sin guía y completa sus nombres y
            apellidos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {mensajeExito && (
            <div
              role="status"
              className="mb-5 flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm text-success"
            >
              <CircleCheck
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <span>{mensajeExito}</span>
            </div>
          )}

          {usuariosCandidatos.length === 0 ? (
            <div className="flex flex-col items-start gap-2">
              <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
                <Users aria-hidden="true" className="size-5" />
              </span>
              <p className="font-medium">No hay usuarios candidatos</p>
              <p className="text-sm leading-6 text-muted-foreground">
                Todos los usuarios activos ya tienen un guía asociado o no hay
                usuarios activos disponibles. Solo se pueden registrar usuarios
                activos que aún no sean guías.
              </p>
            </div>
          ) : (
            <form
              noValidate
              onSubmit={onSubmit}
              className="flex flex-col gap-5"
            >
              {errorServidor && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  <CircleAlert
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <span>{errorServidor}</span>
                </div>
              )}

              <FieldSet>
                <FieldLegend>Usuario</FieldLegend>
                <Field
                  data-invalid={Boolean(errors.userId) || undefined}
                  className="gap-2"
                >
                  <Controller
                    control={control}
                    name="userId"
                    render={({ field }) => (
                      <RadioGroup
                        name={field.name}
                        value={
                          field.value === undefined
                            ? null
                            : String(field.value)
                        }
                        onValueChange={(valor) => {
                          field.onChange(
                            valor === null || valor === ""
                              ? undefined
                              : Number(valor),
                          )
                        }}
                        disabled={enviando}
                        aria-invalid={errors.userId ? true : undefined}
                        aria-describedby={
                          errors.userId ? "userId-error" : undefined
                        }
                        className="gap-2"
                      >
                        {usuariosCandidatos.map((usuario) => {
                          const id = `usuario-${usuario.id}`
                          return (
                            <div
                              key={usuario.id}
                              className="flex items-start gap-3 rounded-lg border border-input p-3 transition-colors hover:bg-muted/50 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50"
                            >
                              <RadioGroupItem
                                id={id}
                                value={String(usuario.id)}
                                aria-labelledby={`${id}-label`}
                                aria-describedby={`${id}-email`}
                              />
                              <Label
                                htmlFor={id}
                                id={`${id}-label`}
                                className="flex cursor-pointer flex-col items-start gap-0.5 font-normal"
                              >
                                <span className="text-sm font-medium">
                                  {usuario.fullName}
                                </span>
                                <span
                                  id={`${id}-email`}
                                  className="text-xs text-muted-foreground"
                                >
                                  {usuario.email}
                                </span>
                              </Label>
                            </div>
                          )
                        })}
                      </RadioGroup>
                    )}
                  />
                  <FieldDescription>
                    Solo se ofrecen usuarios activos que aún no tienen guía.
                  </FieldDescription>
                  {errors.userId && (
                    <FieldError
                      id="userId-error"
                      className="flex items-center gap-1.5"
                    >
                      <CircleAlert
                        aria-hidden="true"
                        className="size-4 shrink-0"
                      />
                      {errors.userId.message}
                    </FieldError>
                  )}
                </Field>
              </FieldSet>

              <FormField
                id="names"
                label="Nombres"
                error={errors.names?.message}
                required
              >
                {(control) => (
                  <Input
                    {...control}
                    {...register("names")}
                    type="text"
                    autoComplete="given-name"
                    maxLength={100}
                  />
                )}
              </FormField>

              <FormField
                id="surnames"
                label="Apellidos"
                error={errors.surnames?.message}
                required
              >
                {(control) => (
                  <Input
                    {...control}
                    {...register("surnames")}
                    type="text"
                    autoComplete="family-name"
                    maxLength={100}
                  />
                )}
              </FormField>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={enviando}
              >
                <UserPlus aria-hidden="true" data-icon="inline-start" />
                {enviando ? "Registrando…" : "Registrar guía"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <section
        aria-labelledby="guias-registrados"
        className="flex flex-col gap-3"
      >
        <div className="flex flex-col gap-1">
          <h2
            id="guias-registrados"
            className="font-heading text-xl font-medium"
          >
            Guías registrados
          </h2>
          <p className="text-sm text-muted-foreground">
            {guias.length === 0
              ? "Sin guías registrados"
              : `${guias.length} ${
                  guias.length === 1 ? "guía registrado" : "guías registrados"
                }`}
          </p>
        </div>

        {guias.length === 0 ? (
          <Card className="py-0">
            <div className="flex flex-col items-start gap-2 p-6">
              <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
                <Users aria-hidden="true" className="size-5" />
              </span>
              <p className="font-medium">Aún no hay guías registrados</p>
              <p className="max-w-md text-sm leading-6 text-muted-foreground">
                Usa el formulario para registrar al primer guía a partir de un
                usuario activo sin guía.
              </p>
            </div>
          </Card>
        ) : (
          <ul
            aria-label="Listado de guías registrados"
            className="flex flex-col gap-3"
          >
            {guias.map((guia) => (
              <FichaGuia
                key={guia.id}
                guia={guia}
                idiomasCatalogo={datosIniciales.idiomas}
                accionAsignarIdiomas={accionAsignarIdiomas}
                onActualizar={actualizarGuia}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export { GestionGuias }
