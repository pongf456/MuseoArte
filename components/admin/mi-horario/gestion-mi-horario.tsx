"use client"

import { useState, type FormEvent } from "react"
import {
  CalendarClock,
  CircleAlert,
  CircleCheck,
  FilterXIcon,
} from "lucide-react"
import {
  esquemaSeleccionBloquesTrabajo,
  type BloqueTrabajoDTO,
  type DatosBloquesTrabajoDTO,
  type HorarioDTO,
} from "@/modules/guias/application"
import {
  compararHorarios,
  DIAS_SEMANA,
  ETIQUETAS_DIA,
  filtrarBloquesTrabajo,
  MENSAJE_BLOQUE_REQUERIDO,
  type DiaSemana,
} from "@/modules/guias/domain"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { ResultadoSeleccionBloquesTrabajoUI } from "./tipos"

type GestionMiHorarioProps = {
  datosIniciales: DatosBloquesTrabajoDTO
  accionSeleccionar: (
    datos: unknown,
  ) => Promise<ResultadoSeleccionBloquesTrabajoUI>
}

type EstadoSeleccion = Record<number, { marcado: boolean; cupo: string }>

const ESTILO_SELECT =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"

function etiquetaBloque(horario: HorarioDTO): string {
  return `${ETIQUETAS_DIA[horario.day]} de ${horario.startTime} a ${
    horario.endTime
  }`
}

function aNumeroCupo(valor: string): number {
  const recortado = valor.trim()
  return recortado === "" ? Number.NaN : Number(recortado)
}

function GestionMiHorario({
  datosIniciales,
  accionSeleccionar,
}: GestionMiHorarioProps) {
  const [bloques, setBloques] = useState<BloqueTrabajoDTO[]>(() =>
    [...datosIniciales.bloques].sort((a, b) =>
      compararHorarios(a.horario, b.horario),
    ),
  )
  const [seleccion, setSeleccion] = useState<EstadoSeleccion>({})
  const [erroresCupo, setErroresCupo] = useState<Record<number, string>>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [mensajeExito, setMensajeExito] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [diaFiltro, setDiaFiltro] = useState<DiaSemana | "todos">("todos")
  const [soloSeleccionados, setSoloSeleccionados] = useState(false)

  const disponibles = bloques.filter((bloque) => !bloque.seleccionado)
  const seleccionados = bloques.length - disponibles.length
  const hayFiltros = diaFiltro !== "todos" || soloSeleccionados
  const bloquesVisibles = filtrarBloquesTrabajo(bloques, {
    dia: diaFiltro === "todos" ? undefined : diaFiltro,
    soloSeleccionados,
  })
  const disponiblesVisibles = bloquesVisibles.filter(
    (bloque) => !bloque.seleccionado,
  ).length
  const limpiarFiltros = () => {
    setDiaFiltro("todos")
    setSoloSeleccionados(false)
  }

  const alternarBloque = (scheduleId: number, marcado: boolean) => {
    setSeleccion((actual) => ({
      ...actual,
      [scheduleId]: {
        marcado,
        cupo: actual[scheduleId]?.cupo ?? "",
      },
    }))
    setErroresCupo((actual) => {
      if (!(scheduleId in actual)) return actual
      const siguiente = { ...actual }
      delete siguiente[scheduleId]
      return siguiente
    })
  }

  const cambiarCupo = (scheduleId: number, cupo: string) => {
    setSeleccion((actual) => ({
      ...actual,
      [scheduleId]: {
        marcado: actual[scheduleId]?.marcado ?? true,
        cupo,
      },
    }))
    setErroresCupo((actual) => {
      if (!(scheduleId in actual)) return actual
      const siguiente = { ...actual }
      delete siguiente[scheduleId]
      return siguiente
    })
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (enviando) return
    setErrorGeneral(null)
    setMensajeExito(null)
    setErroresCupo({})

    const elegidos = disponibles.filter(
      (bloque) => seleccion[bloque.horario.id]?.marcado,
    )
    if (elegidos.length === 0) {
      setErrorGeneral(MENSAJE_BLOQUE_REQUERIDO)
      return
    }

    const carga = elegidos.map((bloque) => ({
      scheduleId: bloque.horario.id,
      maxCapacity: aNumeroCupo(
        seleccion[bloque.horario.id]?.cupo ?? "",
      ),
    }))
    const parseo = esquemaSeleccionBloquesTrabajo.safeParse({
      bloques: carga,
    })
    if (!parseo.success) {
      const erroresCampo: Record<number, string> = {}
      let general: string | null = null
      for (const issue of parseo.error.issues) {
        const [, indice, campo] = issue.path
        if (
          campo === "maxCapacity" &&
          typeof indice === "number" &&
          carga[indice]
        ) {
          erroresCampo[carga[indice].scheduleId] = issue.message
        } else if (!general) {
          general = issue.message
        }
      }
      setErroresCupo(erroresCampo)
      setErrorGeneral(general ?? "Revisa los cupos seleccionados.")
      return
    }

    setEnviando(true)
    try {
      const resultado = await accionSeleccionar(parseo.data)
      if (!resultado.ok) {
        if (resultado.codigo === "validacion") {
          const erroresCampo: Record<number, string> = {}
          for (const [scheduleId, mensaje] of Object.entries(
            resultado.errores.cupos ?? {},
          )) {
            erroresCampo[Number(scheduleId)] = mensaje
          }
          setErroresCupo(erroresCampo)
        }
        setErrorGeneral(resultado.mensaje)
        return
      }

      const creados = resultado.bloques
      setBloques((actuales) => {
        const porHorario = new Map(
          creados.map((bloque) => [bloque.horario.id, bloque]),
        )
        const actualizados = actuales.map(
          (bloque) => porHorario.get(bloque.horario.id) ?? bloque,
        )
        const existentes = new Set(
          actuales.map((bloque) => bloque.horario.id),
        )
        const nuevos = creados.filter(
          (bloque) => !existentes.has(bloque.horario.id),
        )
        return [...actualizados, ...nuevos].sort((a, b) =>
          compararHorarios(a.horario, b.horario),
        )
      })
      setSeleccion((actual) => {
        const siguiente = { ...actual }
        for (const bloque of creados) {
          delete siguiente[bloque.horario.id]
        }
        return siguiente
      })
      setMensajeExito(
        creados.length === 1
          ? `Seleccionaste ${etiquetaBloque(
              creados[0].horario,
            )} con cupo máximo ${creados[0].maxCapacity}.`
          : `Seleccionaste ${creados.length} bloques de trabajo.`,
      )
    } catch {
      setErrorGeneral(
        "No se pudieron seleccionar los bloques. Inténtalo de nuevo.",
      )
    } finally {
      setEnviando(false)
    }
  }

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
            guía desde /admin/guias para poder seleccionar bloques de trabajo.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  if (bloques.length === 0) {
    return (
      <Card className="py-0">
        <CardContent className="flex flex-col items-start gap-2 p-6">
          <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
            <CalendarClock aria-hidden="true" className="size-5" />
          </span>
          <p className="font-medium">Aún no hay bloques de trabajo definidos</p>
          <p className="max-w-md text-sm leading-6 text-muted-foreground">
            Un operador debe registrar horarios semanales desde /admin/horarios
            antes de que puedas seleccionar tu disponibilidad.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="py-0">
        <CardHeader className="border-b">
          <CardTitle>Bloques de trabajo</CardTitle>
          <CardDescription>
            Guía: {datosIniciales.guia.names} {datosIniciales.guia.surnames}.
            Selecciona los bloques disponibles e indica el cupo máximo de
            asistentes para cada uno.
          </CardDescription>
        </CardHeader>
        <div
          role="search"
          aria-label="Filtrar bloques de trabajo"
          className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:flex-wrap sm:items-end"
        >
          <div className="flex flex-col gap-2 sm:w-56">
            <Label htmlFor="filtro-mi-horario-dia">Día</Label>
            <select
              id="filtro-mi-horario-dia"
              value={diaFiltro}
              onChange={(event) =>
                setDiaFiltro(
                  event.target.value === "todos"
                    ? "todos"
                    : (Number(event.target.value) as DiaSemana),
                )
              }
              className={ESTILO_SELECT}
            >
              <option value="todos">Todos los días</option>
              {DIAS_SEMANA.map((dia) => (
                <option key={dia} value={String(dia)}>
                  {ETIQUETAS_DIA[dia]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 sm:pb-1.5">
            <Checkbox
              id="filtro-mi-horario-solo-seleccionados"
              checked={soloSeleccionados}
              onCheckedChange={(valor) => setSoloSeleccionados(valor)}
            />
            <Label
              htmlFor="filtro-mi-horario-solo-seleccionados"
              className="cursor-pointer font-normal"
            >
              Solo mis bloques seleccionados
            </Label>
          </div>
          {hayFiltros && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={limpiarFiltros}
            >
              <FilterXIcon aria-hidden="true" data-icon="inline-start" />
              Limpiar filtros
            </Button>
          )}
        </div>
        <form noValidate onSubmit={onSubmit}>
          {mensajeExito && (
            <div
              role="status"
              className="mx-4 mt-4 flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm text-success"
            >
              <CircleCheck
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <span>{mensajeExito}</span>
            </div>
          )}

          {errorGeneral && (
            <div
              role="alert"
              className="mx-4 mt-4 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              <CircleAlert
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <span>{errorGeneral}</span>
            </div>
          )}

          {bloquesVisibles.length === 0 ? (
            <div className="flex flex-col items-start gap-2 p-6">
              {soloSeleccionados && seleccionados === 0 ? (
                <>
                  <p className="font-medium">
                    Aún no tienes bloques de trabajo seleccionados
                  </p>
                  <p className="max-w-md text-sm leading-6 text-muted-foreground">
                    Selecciona un bloque disponible para que aparezca en esta
                    vista.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-medium">
                    No hay bloques de trabajo para los filtros seleccionados
                  </p>
                  <p className="max-w-md text-sm leading-6 text-muted-foreground">
                    Prueba con otro día o limpia los filtros para ver todos los
                    bloques.
                  </p>
                </>
              )}
            </div>
          ) : (
          <ul className="divide-y">
            {bloquesVisibles.map((bloque) => {
              const horario = bloque.horario
              const etiqueta = etiquetaBloque(horario)
              const estado = seleccion[horario.id]
              const marcado = estado?.marcado ?? false
              const checkboxId = `bloque-${horario.id}`
              const cupoId = `cupo-${horario.id}`
              return (
                <li
                  key={horario.id}
                  className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
                        <CalendarClock
                          aria-hidden="true"
                          className="size-4"
                        />
                      </span>
                      <p className="font-medium">{ETIQUETAS_DIA[horario.day]}</p>
                      {bloque.seleccionado ? (
                        <Badge variant="secondary">
                          <CircleCheck aria-hidden="true" />
                          Seleccionado
                        </Badge>
                      ) : (
                        <Badge variant="outline">Sin seleccionar</Badge>
                      )}
                    </div>
                    <p className="text-sm tabular-nums text-muted-foreground">
                      {horario.startTime} – {horario.endTime}
                    </p>
                    {bloque.seleccionado && (
                      <p className="text-sm">
                        Cupo máximo:{" "}
                        <span className="font-medium tabular-nums">
                          {bloque.maxCapacity}
                        </span>
                      </p>
                    )}
                  </div>

                  {!bloque.seleccionado && (
                    <div className="flex w-full flex-col gap-3 sm:w-72">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id={checkboxId}
                          aria-label={`Seleccionar ${etiqueta}`}
                          checked={marcado}
                          disabled={enviando}
                          onCheckedChange={(valor) =>
                            alternarBloque(horario.id, valor)
                          }
                        />
                        <Label
                          htmlFor={checkboxId}
                          className="cursor-pointer font-normal"
                        >
                          Seleccionar bloque
                        </Label>
                      </div>
                      <FormField
                        id={cupoId}
                        label={`Cupo máximo para ${etiqueta}`}
                        error={erroresCupo[horario.id]}
                        required
                        disabled={!marcado || enviando}
                      >
                        {(control) => (
                          <Input
                            {...control}
                            type="number"
                            inputMode="numeric"
                            min={1}
                            step={1}
                            value={estado?.cupo ?? ""}
                            onChange={(event) =>
                              cambiarCupo(horario.id, event.target.value)
                            }
                          />
                        )}
                      </FormField>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          )}

          <div className="flex flex-col gap-3 border-t px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {seleccionados} de {bloques.length}{" "}
              {bloques.length === 1 ? "bloque seleccionado" : "bloques seleccionados"}
              {hayFiltros
                ? ` · Mostrando ${bloquesVisibles.length} de ${bloques.length}`
                : ""}
            </p>
            {disponibles.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Ya seleccionaste todos los bloques disponibles.
              </p>
            ) : disponiblesVisibles === 0 ? (
              <p className="text-sm text-muted-foreground">
                No hay bloques sin seleccionar con los filtros aplicados.
              </p>
            ) : (
              <Button type="submit" disabled={enviando}>
                {enviando
                  ? "Guardando…"
                  : "Guardar bloques seleccionados"}
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  )
}

export { GestionMiHorario }
