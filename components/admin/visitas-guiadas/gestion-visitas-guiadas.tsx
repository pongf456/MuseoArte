"use client"

import { useState } from "react"
import Link from "next/link"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { BookOpen, CircleAlert, CircleCheck } from "lucide-react"
import {
  esquemaProgramarVisitaGuiada,
  type DatosGestionVisitasGuiadasDTO,
  type RegistroVisitaGuiadaFormulario,
  type VisitaGuiadaDTO,
} from "@/modules/guias/application"
import {
  compararVisitasGuiadas,
  ETIQUETAS_DIA,
} from "@/modules/guias/domain"
import { FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { ResultadoProgramarVisitaGuiadaUI } from "./tipos"

type GestionVisitasGuiadasProps = {
  datosIniciales: DatosGestionVisitasGuiadasDTO
  accionProgramar: (datos: unknown) => Promise<ResultadoProgramarVisitaGuiadaUI>
}

const VALORES_INICIALES: Partial<RegistroVisitaGuiadaFormulario> = {
  guideId: undefined,
  scheduleId: undefined,
  maxCapacity: undefined,
}

function etiquetaHorario(horario: {
  day: keyof typeof ETIQUETAS_DIA
  startTime: string
  endTime: string
}): string {
  return `${ETIQUETAS_DIA[horario.day]} de ${horario.startTime} a ${horario.endTime}`
}

function GestionVisitasGuiadas({
  datosIniciales,
  accionProgramar,
}: GestionVisitasGuiadasProps) {
  const [visitas, setVisitas] = useState<VisitaGuiadaDTO[]>(() =>
    [...datosIniciales.visitas].sort(compararVisitasGuiadas),
  )
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const [mensajeExito, setMensajeExito] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control: formControl,
    formState: { errors },
  } = useForm<RegistroVisitaGuiadaFormulario>({
    resolver: zodResolver(esquemaProgramarVisitaGuiada),
    defaultValues: VALORES_INICIALES,
  })

  const guias = datosIniciales.guias
  const horarios = datosIniciales.horarios
  const sinGuias = guias.length === 0
  const sinHorarios = horarios.length === 0
  const itemsGuias = guias.map((guia) => ({
    label: `${guia.names} ${guia.surnames}`,
    value: String(guia.id),
  }))
  const itemsHorarios = horarios.map((horario) => ({
    label: etiquetaHorario(horario),
    value: String(horario.id),
  }))

  const onSubmit = handleSubmit(
    async (datos) => {
      if (enviando) return
      setEnviando(true)
      setErrorServidor(null)
      setMensajeExito(null)
      try {
        const resultado = await accionProgramar(datos)
        if (!resultado.ok) {
          if (resultado.codigo === "validacion") {
            if (resultado.errores.guideId) {
              setError("guideId", {
                type: "server",
                message: resultado.errores.guideId,
              })
            }
            if (resultado.errores.scheduleId) {
              setError("scheduleId", {
                type: "server",
                message: resultado.errores.scheduleId,
              })
            }
            if (resultado.errores.maxCapacity) {
              setError("maxCapacity", {
                type: "server",
                message: resultado.errores.maxCapacity,
              })
            }
          }
          setErrorServidor(resultado.mensaje)
          return
        }
        const nueva = resultado.visita
        setVisitas((actuales) =>
          [...actuales, nueva].sort(compararVisitasGuiadas),
        )
        setMensajeExito(
          `Se programó la visita de ${nueva.guia.names} ${
            nueva.guia.surnames
          } el ${ETIQUETAS_DIA[
            nueva.horario.day
          ].toLowerCase()} de ${nueva.horario.startTime} a ${
            nueva.horario.endTime
          } con cupo ${nueva.maxCapacity}.`,
        )
        reset(VALORES_INICIALES, { keepFieldsRef: true })
      } catch {
        setErrorServidor(
          "No se pudo programar la visita guiada. Inténtalo de nuevo.",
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

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>Programar visita guiada</CardTitle>
          <CardDescription>
            Asigna un guía a un horario existente y define el cupo máximo de
            asistentes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sinGuias || sinHorarios ? (
            <div className="flex flex-col items-start gap-3">
              <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
                <BookOpen aria-hidden="true" className="size-5" />
              </span>
              <p className="font-medium">
                Faltan datos para programar visitas
              </p>
              <p className="text-sm leading-6 text-muted-foreground">
                Necesitas al menos un guía registrado y un horario disponible
                antes de programar una visita guiada.
              </p>
              <ul className="flex flex-col gap-2 text-sm">
                {sinGuias && (
                  <li>
                    No hay guías registrados.{" "}
                    <Link
                      href="/admin/guias"
                      className="font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      Registrar guías
                    </Link>
                  </li>
                )}
                {sinHorarios && (
                  <li>
                    No hay horarios disponibles.{" "}
                    <Link
                      href="/admin/horarios"
                      className="font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      Registrar horarios
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          ) : (
            <form
              noValidate
              onSubmit={onSubmit}
              className="flex flex-col gap-5"
            >
              {mensajeExito && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm text-success"
                >
                  <CircleCheck
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <span>{mensajeExito}</span>
                </div>
              )}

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

              <FormField
                id="guideId"
                label="Guía"
                error={errors.guideId?.message}
                required
              >
                {(fieldControl) => (
                  <Controller
                    control={formControl}
                    name="guideId"
                    render={({ field }) => (
                      <Select
                        items={itemsGuias}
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
                      >
                        <SelectTrigger
                          id={fieldControl.id}
                          aria-describedby={fieldControl["aria-describedby"]}
                          aria-invalid={fieldControl["aria-invalid"]}
                          className="w-full"
                        >
                          <SelectValue placeholder="Selecciona un guía" />
                        </SelectTrigger>
                        <SelectContent
                          alignItemWithTrigger={false}
                          side="bottom"
                        >
                          <SelectGroup>
                            {itemsGuias.map((item) => (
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

              <FormField
                id="scheduleId"
                label="Horario"
                error={errors.scheduleId?.message}
                required
              >
                {(fieldControl) => (
                  <Controller
                    control={formControl}
                    name="scheduleId"
                    render={({ field }) => (
                      <Select
                        items={itemsHorarios}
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
                      >
                        <SelectTrigger
                          id={fieldControl.id}
                          aria-describedby={fieldControl["aria-describedby"]}
                          aria-invalid={fieldControl["aria-invalid"]}
                          className="w-full"
                        >
                          <SelectValue placeholder="Selecciona un horario" />
                        </SelectTrigger>
                        <SelectContent
                          alignItemWithTrigger={false}
                          side="bottom"
                        >
                          <SelectGroup>
                            {itemsHorarios.map((item) => (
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

              <FormField
                id="maxCapacity"
                label="Cupo máximo"
                description="Número entero mayor que cero."
                error={errors.maxCapacity?.message}
                required
              >
                {(fieldControl) => (
                  <Input
                    {...fieldControl}
                    {...register("maxCapacity", { valueAsNumber: true })}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                  />
                )}
              </FormField>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={enviando}
              >
                {enviando ? "Programando…" : "Programar visita guiada"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <section
        aria-labelledby="visitas-programadas"
        className="flex flex-col gap-3"
      >
        <div className="flex flex-col gap-1">
          <h2
            id="visitas-programadas"
            className="font-heading text-xl font-medium"
          >
            Visitas programadas
          </h2>
          <p className="text-sm text-muted-foreground">
            {visitas.length === 0
              ? "Sin visitas programadas"
              : `${visitas.length} ${
                  visitas.length === 1
                    ? "visita programada"
                    : "visitas programadas"
                }`}
          </p>
        </div>

        <Card className="py-0">
          {visitas.length === 0 ? (
            <div className="flex flex-col items-start gap-2 p-6">
              <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
                <BookOpen aria-hidden="true" className="size-5" />
              </span>
              <p className="font-medium">Aún no hay visitas programadas</p>
              <p className="max-w-md text-sm leading-6 text-muted-foreground">
                Usa el formulario para programar la primera visita guiada y
                asociarla a un guía.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">
                  Visitas guiadas programadas ordenadas por día, hora de inicio
                  y guía
                </caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Guía
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Día
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Horario
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Cupo máximo
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visitas.map((visita) => (
                    <tr key={visita.id} className="border-b last:border-b-0">
                      <th
                        scope="row"
                        className="px-4 py-2.5 text-left font-medium"
                      >
                        {visita.guia.names} {visita.guia.surnames}
                      </th>
                      <td className="px-4 py-2.5">
                        {ETIQUETAS_DIA[visita.horario.day]}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums">
                        {visita.horario.startTime} – {visita.horario.endTime}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums">
                        {visita.maxCapacity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>
    </div>
  )
}

export { GestionVisitasGuiadas }
