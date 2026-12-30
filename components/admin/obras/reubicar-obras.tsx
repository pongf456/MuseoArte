"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { CircleAlert, MapPin, Truck } from "lucide-react"
import type {
  ObraEnTransitoDTO,
  UbicacionDTO,
} from "@/modules/inventario/application"
import { FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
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
import type { ResultadoReubicarObraUI } from "./tipos"

type ReubicarObrasProps = {
  obrasIniciales: ObraEnTransitoDTO[]
  ubicaciones: UbicacionDTO[]
  accionReubicar: (datos: unknown) => Promise<ResultadoReubicarObraUI>
}

function ReubicarObras({
  obrasIniciales,
  ubicaciones,
  accionReubicar,
}: ReubicarObrasProps) {
  const [obras, setObras] = useState<ObraEnTransitoDTO[]>(() => [
    ...obrasIniciales,
  ])
  const [obraSeleccionada, setObraSeleccionada] =
    useState<ObraEnTransitoDTO | null>(null)
  const [ubicacionDestino, setUbicacionDestino] = useState<string | null>(null)
  const [errorCampo, setErrorCampo] = useState<string | null>(null)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const enviandoRef = useRef(false)

  const sinUbicaciones = ubicaciones.length === 0
  const salas = ubicaciones.filter((ubicacion) => ubicacion.type === "room")
  const bovedas = ubicaciones.filter((ubicacion) => ubicacion.type === "vault")
  const itemsUbicacion = ubicaciones.map((ubicacion) => ({
    value: String(ubicacion.id),
    label: ubicacion.name,
  }))

  const cerrarDialogo = () => {
    if (enviandoRef.current) return
    setObraSeleccionada(null)
    setUbicacionDestino(null)
    setErrorCampo(null)
    setErrorGeneral(null)
  }

  const confirmarReubicacion = async () => {
    if (!obraSeleccionada || enviandoRef.current) return
    if (ubicacionDestino === null) {
      setErrorCampo("Selecciona una ubicación destino.")
      return
    }
    const objetivo = obraSeleccionada
    const nuevaUbicacionId = Number(ubicacionDestino)
    enviandoRef.current = true
    setEnviando(true)
    setErrorCampo(null)
    setErrorGeneral(null)
    try {
      const resultado = await accionReubicar({
        artworkId: objetivo.id,
        locationId: nuevaUbicacionId,
      })
      if (!resultado.ok) {
        if (
          resultado.codigo === "no_en_transito" ||
          resultado.codigo === "no_encontrado"
        ) {
          setObras((actuales) =>
            actuales.filter((obra) => obra.id !== objetivo.id),
          )
          setObraSeleccionada(null)
          setUbicacionDestino(null)
          toast.error(resultado.mensaje)
          return
        }
        if (resultado.codigo === "validacion") {
          setErrorCampo(resultado.errores.locationId ?? null)
        }
        setErrorGeneral(resultado.mensaje)
        toast.error(resultado.mensaje)
        return
      }
      const obraActualizada = resultado.obra
      setObras((actuales) =>
        actuales.map((obra) =>
          obra.id === obraActualizada.id
            ? {
                ...obra,
                name: obraActualizada.name,
                author: obraActualizada.author,
                location: obraActualizada.location,
              }
            : obra,
        ),
      )
      setObraSeleccionada(null)
      setUbicacionDestino(null)
      toast.success(
        `Se reubicó «${obraActualizada.name}» en «${obraActualizada.location.name}».`,
      )
    } catch {
      const mensaje = "No se pudo reubicar la obra. Inténtalo de nuevo."
      setErrorGeneral(mensaje)
      toast.error(mensaje)
    } finally {
      enviandoRef.current = false
      setEnviando(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {sinUbicaciones && (
        <Card>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MapPin aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>No hay ubicaciones disponibles</EmptyTitle>
              <EmptyDescription>
                Un curador debe crear al menos una sala o bóveda antes de
                reubicar obras en tránsito.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <p className="text-sm text-muted-foreground">
                Consulta las ubicaciones registradas o solicita su creación en{" "}
                <Link
                  href="/admin/ubicaciones"
                  className="underline underline-offset-4 hover:text-foreground"
                >
                  Ubicaciones
                </Link>
                .
              </p>
            </EmptyContent>
          </Empty>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck aria-hidden="true" className="size-4 text-primary" />
            Obras en tránsito
          </CardTitle>
          <CardDescription>
            Obras prestadas con un ítem de préstamo activo. Selecciona una obra
            y su ubicación destino para actualizar su ubicación actual.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          {obras.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Truck aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>No hay obras en tránsito</EmptyTitle>
                <EmptyDescription>
                  Cuando una obra tenga un préstamo activo pendiente de
                  devolución o rechazo, aparecerá aquí para reubicarla.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableCaption className="sr-only">
                Obras en tránsito con su ubicación actual
              </TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col" className="px-4">
                    Obra
                  </TableHead>
                  <TableHead scope="col" className="px-4">
                    Ubicación actual
                  </TableHead>
                  <TableHead scope="col" className="px-4 text-right">
                    Acción
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {obras.map((obra) => (
                  <TableRow key={obra.id}>
                    <TableCell className="px-4 whitespace-normal">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium">{obra.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {obra.author}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 whitespace-normal">
                      {obra.location.name}
                    </TableCell>
                    <TableCell className="px-4 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={`Reubicar ${obra.name}`}
                        disabled={sinUbicaciones}
                        onClick={() => {
                          setObraSeleccionada(obra)
                          setUbicacionDestino(null)
                          setErrorCampo(null)
                          setErrorGeneral(null)
                        }}
                      >
                        <Truck aria-hidden="true" data-icon="inline-start" />
                        Reubicar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {obraSeleccionada && (
        <Dialog
          open
          onOpenChange={(abierto) => {
            if (!abierto) cerrarDialogo()
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reubicar obra</DialogTitle>
              <DialogDescription>
                Selecciona la ubicación destino para «{obraSeleccionada.name}».
                Su ubicación actual es «{obraSeleccionada.location.name}».
              </DialogDescription>
            </DialogHeader>

            <FormField
              id="reubicar-ubicacion"
              label="Ubicación destino"
              description="Sala o bóveda existente donde se ubicará la obra."
              error={errorCampo ?? undefined}
              required
              disabled={enviando}
            >
              {(controlCampo) => (
                <Select
                  items={itemsUbicacion}
                  value={ubicacionDestino}
                  onValueChange={(valor) =>
                    setUbicacionDestino(
                      valor === null || valor === "" ? null : String(valor),
                    )
                  }
                  disabled={enviando}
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
            </FormField>

            {errorGeneral && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                <CircleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>{errorGeneral}</span>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={cerrarDialogo}
                disabled={enviando}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={confirmarReubicacion}
                disabled={enviando}
              >
                {enviando ? (
                  <>
                    <Spinner aria-label="Reubicando" data-icon="inline-start" />
                    Reubicando…
                  </>
                ) : (
                  "Confirmar reubicación"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

export { ReubicarObras }
