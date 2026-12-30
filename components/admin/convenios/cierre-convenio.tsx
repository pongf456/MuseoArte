"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"
import { Lock } from "lucide-react"
import {
  ETIQUETAS_ESTADO_ITEM_PRESTAMO,
  obtenerItemsPendientesCierre,
  type EstadoConvenio,
} from "@/modules/convenios/domain"
import type {
  ItemPrestamoDetalleDTO,
  ItemPrestamoPendienteCierreDTO,
} from "@/modules/convenios/application"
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
import type { ResultadoCierrePrestamoUI } from "./tipos"

type AccionCierreConvenioProps = {
  convenioId: number
  items: ItemPrestamoDetalleDTO[]
  accionCerrar: (datos: unknown) => Promise<ResultadoCierrePrestamoUI>
  onCerrado: (resultado: { estado: EstadoConvenio }) => void
}

function AccionCierreConvenio({
  convenioId,
  items,
  accionCerrar,
  onCerrado,
}: AccionCierreConvenioProps) {
  const [dialogoAbierto, setDialogoAbierto] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pendientesServidor, setPendientesServidor] = useState<
    ItemPrestamoPendienteCierreDTO[] | null
  >(null)
  const enviandoRef = useRef(false)

  const pendientes =
    pendientesServidor ?? obtenerItemsPendientesCierre(items)
  const hayPendientes = pendientes.length > 0
  const cantidadPendientes =
    pendientes.length === 1
      ? "1 obra pendiente"
      : `${pendientes.length} obras pendientes`

  const abrirDialogo = () => {
    setError(null)
    setPendientesServidor(null)
    setDialogoAbierto(true)
  }

  const cerrarDialogo = () => {
    if (enviandoRef.current) return
    setDialogoAbierto(false)
    setError(null)
    setPendientesServidor(null)
  }

  const confirmarCierre = async () => {
    if (enviandoRef.current || hayPendientes) return
    enviandoRef.current = true
    setEnviando(true)
    setError(null)
    let cierreConfirmado: Extract<ResultadoCierrePrestamoUI, { ok: true }> | null =
      null
    try {
      const resultado = await accionCerrar({ loanAgreementId: convenioId })
      if (!resultado.ok) {
        if (resultado.codigo === "items_pendientes") {
          setPendientesServidor(resultado.itemsPendientes)
        }
        setError(resultado.mensaje)
        toast.error(resultado.mensaje)
        return
      }
      cierreConfirmado = resultado
      setDialogoAbierto(false)
      setError(null)
      setPendientesServidor(null)
      toast.success("Se cerró el convenio de préstamo.")
    } catch {
      const mensaje =
        "No se pudo cerrar el convenio de préstamo. Inténtalo de nuevo."
      setError(mensaje)
      toast.error(mensaje)
    } finally {
      enviandoRef.current = false
      setEnviando(false)
    }
    if (cierreConfirmado) {
      onCerrado({ estado: cierreConfirmado.estado })
    }
  }

  return (
    <>
      <Button type="button" onClick={abrirDialogo}>
        <Lock aria-hidden="true" data-icon="inline-start" />
        Cerrar convenio
      </Button>

      <AlertDialog
        open={dialogoAbierto}
        onOpenChange={(abierto) => {
          if (!abierto) cerrarDialogo()
        }}
      >
        <AlertDialogContent>
          {hayPendientes ? (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  No se puede cerrar el convenio
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Todas las obras del convenio deben estar devueltas antes de
                  cerrarlo. {cantidadPendientes} por devolver:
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

              <ul className="flex max-h-60 flex-col gap-2 overflow-y-auto">
                {pendientes.map((item) => (
                  <li
                    key={item.artworkId}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-sm"
                  >
                    <span className="font-medium text-foreground">
                      {item.artworkName}
                    </span>
                    <span className="text-muted-foreground">
                      {ETIQUETAS_ESTADO_ITEM_PRESTAMO[item.status]}
                    </span>
                  </li>
                ))}
              </ul>

              <AlertDialogFooter>
                <AlertDialogAction type="button" onClick={cerrarDialogo}>
                  Entendido
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          ) : (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Cerrar convenio de préstamo</AlertDialogTitle>
                <AlertDialogDescription>
                  ¿Cerrar el convenio #{convenioId}? El convenio pasará a
                  estado «Cerrado» y quedará de solo consulta. Las obras
                  conservarán su estado actual.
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
                  onClick={confirmarCierre}
                  disabled={enviando}
                >
                  {enviando ? (
                    <>
                      <Spinner aria-label="Cerrando" data-icon="inline-start" />
                      Cerrando…
                    </>
                  ) : (
                    "Confirmar cierre"
                  )}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export { AccionCierreConvenio }
