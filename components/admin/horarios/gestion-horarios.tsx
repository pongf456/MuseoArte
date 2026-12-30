"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlert, CircleCheck, Clock } from "lucide-react"
import {
  esquemaRegistroHorario,
  type HorarioDTO,
  type RegistroHorarioFormulario,
} from "@/modules/guias/application"
import {
  compararHorarios,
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
import type { ResultadoRegistroHorarioUI } from "./tipos"

type GestionHorariosProps = {
  horariosIniciales: HorarioDTO[]
  accionRegistrar: (datos: unknown) => Promise<ResultadoRegistroHorarioUI>
}

const VALORES_INICIALES: RegistroHorarioFormulario = {
  day: 1,
  startTime: "",
  endTime: "",
}

function GestionHorarios({
  horariosIniciales,
  accionRegistrar,
}: GestionHorariosProps) {
  const [horarios, setHorarios] = useState<HorarioDTO[]>(() =>
    [...horariosIniciales].sort(compararHorarios),
  )
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const [mensajeExito, setMensajeExito] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<RegistroHorarioFormulario>({
    resolver: zodResolver(esquemaRegistroHorario),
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
            if (resultado.errores.day) {
              setError("day", {
                type: "server",
                message: resultado.errores.day,
              })
            }
            if (resultado.errores.startTime) {
              setError("startTime", {
                type: "server",
                message: resultado.errores.startTime,
              })
            }
            if (resultado.errores.endTime) {
              setError("endTime", {
                type: "server",
                message: resultado.errores.endTime,
              })
            }
          }
          setErrorServidor(resultado.mensaje)
          return
        }
        setHorarios((actuales) =>
          [...actuales, resultado.horario].sort(compararHorarios),
        )
        setMensajeExito(
          `Se registró el horario de ${ETIQUETAS_DIA[
            resultado.horario.day
          ].toLowerCase()} de ${resultado.horario.startTime} a ${
            resultado.horario.endTime
          }.`,
        )
        reset(VALORES_INICIALES)
      } catch {
        setErrorServidor(
          "No se pudo registrar el horario. Inténtalo de nuevo.",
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
          <CardTitle>Registrar horario</CardTitle>
          <CardDescription>
            Define un bloque semanal recurrente para las visitas guiadas.
          </CardDescription>
        </CardHeader>
        <CardContent>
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
              id="day"
              label="Día"
              description="Usa 1 para lunes y 7 para domingo."
              error={errors.day?.message}
              required
            >
              {(control) => (
                <Input
                  {...control}
                  {...register("day", { valueAsNumber: true })}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={7}
                  step={1}
                />
              )}
            </FormField>

            <FormField
              id="startTime"
              label="Hora de inicio"
              error={errors.startTime?.message}
              required
            >
              {(control) => (
                <Input
                  {...control}
                  {...register("startTime")}
                  type="time"
                  step={60}
                />
              )}
            </FormField>

            <FormField
              id="endTime"
              label="Hora de fin"
              error={errors.endTime?.message}
              required
            >
              {(control) => (
                <Input
                  {...control}
                  {...register("endTime")}
                  type="time"
                  step={60}
                />
              )}
            </FormField>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={enviando}
            >
              {enviando ? "Registrando…" : "Registrar horario"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <section
        aria-labelledby="horarios-registrados"
        className="flex flex-col gap-3"
      >
        <div className="flex flex-col gap-1">
          <h2
            id="horarios-registrados"
            className="font-heading text-xl font-medium"
          >
            Horarios registrados
          </h2>
          <p className="text-sm text-muted-foreground">
            {horarios.length === 0
              ? "Sin horarios registrados"
              : `${horarios.length} ${
                  horarios.length === 1
                    ? "bloque semanal"
                    : "bloques semanales"
                }`}
          </p>
        </div>

        <Card className="py-0">
          {horarios.length === 0 ? (
            <div className="flex flex-col items-start gap-2 p-6">
              <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
                <Clock aria-hidden="true" className="size-5" />
              </span>
              <p className="font-medium">Aún no hay horarios registrados</p>
              <p className="max-w-md text-sm leading-6 text-muted-foreground">
                Usa el formulario para registrar el primer bloque semanal de
                visitas guiadas.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">
                  Horarios semanales de visitas guiadas ordenados por día y
                  hora
                </caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Día
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Inicio
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Fin
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {horarios.map((horario) => (
                    <tr key={horario.id} className="border-b last:border-b-0">
                      <th
                        scope="row"
                        className="px-4 py-2.5 text-left font-medium"
                      >
                        {ETIQUETAS_DIA[horario.day]}
                      </th>
                      <td className="px-4 py-2.5 tabular-nums">
                        {horario.startTime}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums">
                        {horario.endTime}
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

export { GestionHorarios }
