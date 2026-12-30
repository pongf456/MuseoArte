"use client"

import { useRef, useState, type FormEvent } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { CircleAlert } from "lucide-react"
import {
  ETIQUETAS_TIPO_OBRA,
  TIPOS_OBRA,
  esTipoObra,
} from "@/modules/inventario/domain"
import {
  esquemaNuevaObra,
  type DatosObraFormulario,
  type ErroresValidacionObra,
  type ObraResumenDTO,
  type UbicacionDTO,
} from "@/modules/inventario/application"
import type { MuseoExternoDTO } from "@/modules/convenios/application"
import { FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import type {
  ResultadoActualizarObraUI,
  ResultadoRegistroObraUI,
} from "./tipos"

type FormularioObraProps = {
  ubicaciones: UbicacionDTO[]
  museosExternos: MuseoExternoDTO[]
  accionGuardar: (
    datos: unknown,
  ) => Promise<ResultadoRegistroObraUI | ResultadoActualizarObraUI>
  valoresIniciales?: Partial<DatosObraFormulario>
  textoGuardar?: string
  mensajeErrorFallback?: string
  onNoEncontrado?: (mensaje: string) => void
  onGuardado: (obra: ObraResumenDTO) => void
  onCancelar: () => void
}

const VALORES_INICIALES: Partial<DatosObraFormulario> = {
  name: "",
  author: "",
  artisticMovement: "",
  conservationStatus: "",
  type: undefined,
  creationYear: undefined,
  displayDate: "",
  insuredValue: undefined,
  isOwned: true,
  locationId: undefined,
  ownerMuseumId: null,
}

const CAMPOS_VALIDACION: readonly (keyof ErroresValidacionObra)[] = [
  "name",
  "author",
  "type",
  "artisticMovement",
  "conservationStatus",
  "creationYear",
  "displayDate",
  "insuredValue",
  "isOwned",
  "locationId",
  "ownerMuseumId",
]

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

function FormularioObra({
  ubicaciones,
  museosExternos,
  accionGuardar,
  valoresIniciales,
  textoGuardar = "Guardar obra",
  mensajeErrorFallback = "No se pudo registrar la obra. Inténtalo de nuevo.",
  onNoEncontrado,
  onGuardado,
  onCancelar,
}: FormularioObraProps) {
  const [enviando, setEnviando] = useState(false)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const enviandoRef = useRef(false)
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    setFocus,
    formState: { errors },
  } = useForm<DatosObraFormulario>({
    resolver: zodResolver(esquemaNuevaObra),
    defaultValues: valoresIniciales ?? VALORES_INICIALES,
  })

  const isOwned = useWatch({ control, name: "isOwned" })
  const itemsTipo = TIPOS_OBRA.map((tipo) => ({
    value: tipo,
    label: ETIQUETAS_TIPO_OBRA[tipo],
  }))
  const itemsUbicacion = ubicaciones.map((ubicacion) => ({
    value: String(ubicacion.id),
    label: ubicacion.name,
  }))
  const salas = ubicaciones.filter((ubicacion) => ubicacion.type === "room")
  const bovedas = ubicaciones.filter((ubicacion) => ubicacion.type === "vault")
  const itemsMuseo = museosExternos.map((museo) => ({
    value: String(museo.id),
    label: museo.name,
  }))

  function enviar(evento: FormEvent<HTMLFormElement>) {
    void handleSubmit(
      async (datos) => {
        if (enviandoRef.current) return
        enviandoRef.current = true
        setEnviando(true)
        setErrorGeneral(null)
        try {
          const resultado = await accionGuardar({
            ...datos,
            displayDate: datos.displayDate ?? "",
            ownerMuseumId: datos.isOwned ? null : datos.ownerMuseumId,
          })

          if (!resultado.ok) {
            if (resultado.codigo === "validacion") {
              let primerCampo: keyof ErroresValidacionObra | null = null
              for (const campo of CAMPOS_VALIDACION) {
                const mensaje = resultado.errores[campo]
                if (!mensaje) continue
                if (!primerCampo) primerCampo = campo
                setError(campo, { type: "server", message: mensaje })
              }
              if (!primerCampo) {
                setErrorGeneral(resultado.mensaje)
              } else {
                setFocus(primerCampo)
              }
              toast.error(resultado.mensaje)
              return
            }
            if (resultado.codigo === "no_encontrado" && onNoEncontrado) {
              onNoEncontrado(resultado.mensaje)
              return
            }
            setErrorGeneral(resultado.mensaje)
            toast.error(resultado.mensaje)
            return
          }
          onGuardado(resultado.obra)
        } catch {
          setErrorGeneral(mensajeErrorFallback)
          toast.error(mensajeErrorFallback)
        } finally {
          enviandoRef.current = false
          setEnviando(false)
        }
      },
      () => {
        setErrorGeneral(null)
        toast.error("Revisa los datos de la obra.")
      },
    )(evento)
  }

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-4">
      {errorGeneral && (
        <AlertaError id="obra-error-general" mensaje={errorGeneral} />
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="obra-nombre"
          label="Nombre"
          description="Título de la obra. Máximo 200 caracteres."
          error={errors.name?.message}
          required
          disabled={enviando}
        >
          {(controlCampo) => (
            <Input
              {...controlCampo}
              {...register("name")}
              type="text"
              autoComplete="off"
              placeholder="Ej.: Amanecer sobre la ciénaga"
              maxLength={200}
            />
          )}
        </FormField>

        <FormField
          id="obra-autor"
          label="Autor"
          description="Autor de la obra. Máximo 150 caracteres."
          error={errors.author?.message}
          required
          disabled={enviando}
        >
          {(controlCampo) => (
            <Input
              {...controlCampo}
              {...register("author")}
              type="text"
              autoComplete="off"
              placeholder="Ej.: Camila Rendón"
              maxLength={150}
            />
          )}
        </FormField>

        <FormField
          id="obra-tipo"
          label="Tipo"
          error={errors.type?.message}
          required
          disabled={enviando}
        >
          {(controlCampo) => (
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select
                  items={itemsTipo}
                  value={field.value ?? null}
                  onValueChange={(valor) => {
                    field.onChange(
                      esTipoObra(valor) ? valor : undefined,
                    )
                  }}
                  disabled={enviando}
                >
                  <SelectTrigger
                    id={controlCampo.id}
                    aria-describedby={controlCampo["aria-describedby"]}
                    aria-invalid={controlCampo["aria-invalid"]}
                    className="w-full"
                  >
                    <SelectValue placeholder="Selecciona un tipo" />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false} side="bottom">
                    <SelectGroup>
                      {itemsTipo.map((item) => (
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
          id="obra-corriente"
          label="Corriente artística"
          description="Movimiento o corriente artística. Máximo 100 caracteres."
          error={errors.artisticMovement?.message}
          required
          disabled={enviando}
        >
          {(controlCampo) => (
            <Input
              {...controlCampo}
              {...register("artisticMovement")}
              type="text"
              autoComplete="off"
              placeholder="Ej.: Impresionismo"
              maxLength={100}
            />
          )}
        </FormField>

        <FormField
          id="obra-anio"
          label="Año de creación"
          description="Número entero entre 1 y 9999."
          error={errors.creationYear?.message}
          required
          disabled={enviando}
        >
          {(controlCampo) => (
            <Input
              {...controlCampo}
              {...register("creationYear", { valueAsNumber: true })}
              type="number"
              inputMode="numeric"
              min={1}
              max={9999}
              step={1}
              placeholder="Ej.: 1897"
            />
          )}
        </FormField>

        <FormField
          id="obra-conservacion"
          label="Estado de conservación"
          description="Estado actual de la obra. Máximo 30 caracteres."
          error={errors.conservationStatus?.message}
          required
          disabled={enviando}
        >
          {(controlCampo) => (
            <Input
              {...controlCampo}
              {...register("conservationStatus")}
              type="text"
              autoComplete="off"
              placeholder="Ej.: Excelente"
              maxLength={30}
            />
          )}
        </FormField>

        <FormField
          id="obra-valor"
          label="Valor asegurado (COP)"
          description="Valor asegurado mayor o igual a 0."
          error={errors.insuredValue?.message}
          required
          disabled={enviando}
        >
          {(controlCampo) => (
            <Input
              {...controlCampo}
              {...register("insuredValue", { valueAsNumber: true })}
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              placeholder="Ej.: 900000"
            />
          )}
        </FormField>

        <FormField
          id="obra-fecha-exhibicion"
          label="Fecha de exhibición"
          description="Opcional. Fecha en que se exhibe o exhibirá la obra."
          error={errors.displayDate?.message}
          disabled={enviando}
        >
          {(controlCampo) => (
            <Input
              {...controlCampo}
              {...register("displayDate")}
              type="date"
            />
          )}
        </FormField>
      </div>

      <FormField
        id="obra-ubicacion"
        label="Ubicación"
        description="Sala o bóveda donde se resguarda la obra."
        error={errors.locationId?.message}
        required
        disabled={enviando}
      >
        {(controlCampo) => (
          <Controller
            control={control}
            name="locationId"
            render={({ field }) => (
              <Select
                items={itemsUbicacion}
                value={
                  field.value === undefined ? null : String(field.value)
                }
                onValueChange={(valor) => {
                  field.onChange(
                    valor === null || valor === "" ? undefined : Number(valor),
                  )
                }}
                disabled={enviando || ubicaciones.length === 0}
              >
                <SelectTrigger
                  id={controlCampo.id}
                  aria-describedby={controlCampo["aria-describedby"]}
                  aria-invalid={controlCampo["aria-invalid"]}
                  className="w-full"
                >
                  <SelectValue placeholder="Selecciona una ubicación" />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false} side="bottom">
                  {salas.length > 0 && (
                    <SelectGroup>
                      <SelectLabel>Salas</SelectLabel>
                      {salas.map((ubicacion) => (
                        <SelectItem
                          key={ubicacion.id}
                          value={String(ubicacion.id)}
                        >
                          {ubicacion.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )}
                  {bovedas.length > 0 && (
                    <SelectGroup>
                      <SelectLabel>Bóvedas</SelectLabel>
                      {bovedas.map((ubicacion) => (
                        <SelectItem
                          key={ubicacion.id}
                          value={String(ubicacion.id)}
                        >
                          {ubicacion.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )}
                </SelectContent>
              </Select>
            )}
          />
        )}
      </FormField>

      <Field
        orientation="horizontal"
        data-invalid={errors.isOwned ? true : undefined}
      >
        <Controller
          control={control}
          name="isOwned"
          render={({ field }) => (
            <Checkbox
              id="obra-propia"
              checked={field.value}
              onCheckedChange={(marcado) => {
                const propio = Boolean(marcado)
                field.onChange(propio)
                if (propio) {
                  setValue("ownerMuseumId", null)
                  clearErrors("ownerMuseumId")
                }
              }}
              disabled={enviando}
              aria-invalid={errors.isOwned ? true : undefined}
              aria-describedby="obra-propia-descripcion"
            />
          )}
        />
        <FieldContent>
          <FieldLabel htmlFor="obra-propia">Obra propia</FieldLabel>
          <FieldDescription id="obra-propia-descripcion">
            Marca si la obra pertenece al museo; desmarca para registrar una
            obra prestada.
          </FieldDescription>
          {errors.isOwned?.message && (
            <FieldError>{errors.isOwned.message}</FieldError>
          )}
        </FieldContent>
      </Field>

      {!isOwned && (
        <FormField
          id="obra-museo"
          label="Museo externo propietario"
          description={
            museosExternos.length === 0
              ? "No hay museos externos registrados. Un curador debe gestionarlos en Museos externos antes de crear obras prestadas."
              : "Museo que presta la obra al museo."
          }
          error={errors.ownerMuseumId?.message}
          required
          disabled={enviando}
        >
          {(controlCampo) => (
            <Controller
              control={control}
              name="ownerMuseumId"
              render={({ field }) => (
                <Select
                  items={itemsMuseo}
                  value={
                    field.value == null ? null : String(field.value)
                  }
                  onValueChange={(valor) => {
                    field.onChange(
                      valor === null || valor === ""
                        ? null
                        : Number(valor),
                    )
                  }}
                  disabled={enviando || museosExternos.length === 0}
                >
                  <SelectTrigger
                    id={controlCampo.id}
                    aria-describedby={controlCampo["aria-describedby"]}
                    aria-invalid={controlCampo["aria-invalid"]}
                    className="w-full"
                  >
                    <SelectValue
                      placeholder={
                        museosExternos.length === 0
                          ? "Sin museos externos registrados"
                          : "Selecciona un museo externo"
                      }
                    />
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
      )}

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
            textoGuardar
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

export { FormularioObra }
