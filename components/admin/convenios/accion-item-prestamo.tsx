"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"
import { BadgeCheck, PackageCheck, RotateCcw } from "lucide-react"
import type { AccionItemPrestamo } from "@/modules/convenios/domain"
import type { ItemPrestamoDetalleDTO } from "@/modules/convenios/application"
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
import { Spinner } from "@/components/ui/spinner"
import type {
  ActualizacionItemPrestamo,
  ResultadoGestionItemPrestamoUI,
} from "./tipos"

type AccionItemPrestamoProps = {
  convenioId: number
  item: ItemPrestamoDetalleDTO
  accionGestionarItem: (
    datos: unknown,
  ) => Promise<ResultadoGestionItemPrestamoUI>
  onActualizado: (resultado: ActualizacionItemPrestamo) => void
}

type ConfiguracionAccion = {
  etiquetaBoton: string
  tituloDialogo: string
  descripcion: (nombre: string) => string
  etiquetaConfirmar: string
  etiquetaEnviando: string
  mensajeExito: (nombre: string) => string
  mensajeError: string
  icono: typeof PackageCheck
}

const CONFIGURACION: Record<AccionItemPrestamo, ConfiguracionAccion> = {
  recepcion: {
    etiquetaBoton: "Registrar recepción",
    tituloDialogo: "Registrar recepción de obra",
    descripcion: (nombre) =>
      `¿Registrar la recepción de «${nombre}»? El ítem pasará a estado «Recibido» y se guardará la fecha y hora actual.`,
    etiquetaConfirmar: "Confirmar recepción",
    etiquetaEnviando: "Registrando…",
    mensajeExito: (nombre) => `Se registró la recepción de «${nombre}».`,
    mensajeError:
      "No se pudo registrar la recepción de la obra. Inténtalo de nuevo.",
    icono: PackageCheck,
  },
  verificacion: {
    etiquetaBoton: "Verificar",
    tituloDialogo: "Verificar obra recibida",
    descripcion: (nombre) =>
      `¿Verificar «${nombre}»? El ítem pasará a estado «Verificado» conservando la fecha de recepción.`,
    etiquetaConfirmar: "Confirmar verificación",
    etiquetaEnviando: "Verificando…",
    mensajeExito: (nombre) => `Se verificó «${nombre}».`,
    mensajeError: "No se pudo verificar la obra. Inténtalo de nuevo.",
    icono: BadgeCheck,
  },
  devolucion: {
    etiquetaBoton: "Registrar devolución",
    tituloDialogo: "Registrar devolución de obra",
    descripcion: (nombre) =>
      `¿Registrar la devolución de «${nombre}» a su museo externo? El ítem pasará a estado «Devuelto» y se guardará la fecha y hora actual.`,
    etiquetaConfirmar: "Confirmar devolución",
    etiquetaEnviando: "Registrando…",
    mensajeExito: (nombre) => `Se registró la devolución de «${nombre}».`,
    mensajeError:
      "No se pudo registrar la devolución de la obra. Inténtalo de nuevo.",
    icono: RotateCcw,
  },
}

function obtenerAcciones(item: ItemPrestamoDetalleDTO): AccionItemPrestamo[] {
  if (item.status === "requested" || item.status === "in_transit") {
    return ["recepcion"]
  }
  if (item.status === "received") return ["verificacion", "devolucion"]
  if (item.status === "verified") return ["devolucion"]
  return []
}

type BotonAccionItemProps = {
  convenioId: number
  item: ItemPrestamoDetalleDTO
  accion: AccionItemPrestamo
  accionGestionarItem: (
    datos: unknown,
  ) => Promise<ResultadoGestionItemPrestamoUI>
  onActualizado: (resultado: ActualizacionItemPrestamo) => void
}

function BotonAccionItem({
  convenioId,
  item,
  accion,
  accionGestionarItem,
  onActualizado,
}: BotonAccionItemProps) {
  const [dialogoAbierto, setDialogoAbierto] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const enviandoRef = useRef(false)

  const configuracion = CONFIGURACION[accion]
  const Icono = configuracion.icono

  const abrirDialogo = () => {
    setError(null)
    setDialogoAbierto(true)
  }

  const cerrarDialogo = () => {
    if (enviandoRef.current) return
    setDialogoAbierto(false)
    setError(null)
  }

  const confirmarAccion = async () => {
    if (enviandoRef.current) return
    enviandoRef.current = true
    setEnviando(true)
    setError(null)
    let actualizacion: ActualizacionItemPrestamo | null = null
    try {
      const resultado = await accionGestionarItem({
        loanAgreementId: convenioId,
        artworkId: item.artworkId,
        accion,
      })
      if (!resultado.ok) {
        setError(resultado.mensaje)
        toast.error(resultado.mensaje)
        return
      }
      actualizacion = {
        artworkId: resultado.artworkId,
        estado: resultado.estado,
        receivedAt: resultado.receivedAt,
        returnedAt: resultado.returnedAt,
      }
      setDialogoAbierto(false)
      setError(null)
      toast.success(configuracion.mensajeExito(item.artworkName))
    } catch {
      setError(configuracion.mensajeError)
      toast.error(configuracion.mensajeError)
    } finally {
      enviandoRef.current = false
      setEnviando(false)
    }
    if (actualizacion) onActualizado(actualizacion)
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`${configuracion.etiquetaBoton} de ${item.artworkName}`}
        onClick={abrirDialogo}
      >
        <Icono aria-hidden="true" data-icon="inline-start" />
        {configuracion.etiquetaBoton}
      </Button>

      <AlertDialog
        open={dialogoAbierto}
        onOpenChange={(abierto) => {
          if (!abierto) cerrarDialogo()
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{configuracion.tituloDialogo}</AlertDialogTitle>
            <AlertDialogDescription>
              {configuracion.descripcion(item.artworkName)}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={enviando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              type="button"
              onClick={confirmarAccion}
              disabled={enviando}
            >
              {enviando ? (
                <>
                  <Spinner
                    aria-label={configuracion.etiquetaEnviando}
                    data-icon="inline-start"
                  />
                  {configuracion.etiquetaEnviando}
                </>
              ) : (
                configuracion.etiquetaConfirmar
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function AccionItemPrestamo({
  convenioId,
  item,
  accionGestionarItem,
  onActualizado,
}: AccionItemPrestamoProps) {
  const acciones = obtenerAcciones(item)
  if (acciones.length === 0) return null

  return (
    <div className="flex flex-wrap justify-end gap-2">
      {acciones.map((accion) => (
        <BotonAccionItem
          key={accion}
          convenioId={convenioId}
          item={item}
          accion={accion}
          accionGestionarItem={accionGestionarItem}
          onActualizado={onActualizado}
        />
      ))}
    </div>
  )
}

export { AccionItemPrestamo }
