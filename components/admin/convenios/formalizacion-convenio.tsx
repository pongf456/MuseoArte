"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"
import { Check } from "lucide-react"
import {
  MENSAJE_FECHA_FIRMA_PRESTAMO_INVALIDA,
  type EstadoConvenio,
} from "@/modules/convenios/domain"
import {
  erroresValidacionFormalizacionPrestamo,
  esquemaFormalizacionConvenio,
} from "@/modules/convenios/application"
import { DatePicker } from "@/components/date-picker"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import type { ResultadoFormalizacionPrestamoUI } from "./tipos"

type AccionFormalizacionProps = {
  convenioId: number
  accionFormalizar: (datos: unknown) => Promise<ResultadoFormalizacionPrestamoUI>
  onFormalizado: (resultado: {
    estado: EstadoConvenio
    signedAt: string
  }) => void
}

function AccionFormalizacion({
  convenioId,
  accionFormalizar,
  onFormalizado,
}: AccionFormalizacionProps) {
  const [dialogoAbierto, setDialogoAbierto] = useState(false)
  const [fechaFirma, setFechaFirma] = useState("")
  const [errorFecha, setErrorFecha] = useState<string | null>(null)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const enviandoRef = useRef(false)

  const abrirDialogo = () => {
    setFechaFirma("")
    setErrorFecha(null)
    setErrorGeneral(null)
    setDialogoAbierto(true)
  }

  const cerrarDialogo = () => {
    if (enviandoRef.current) return
    setDialogoAbierto(false)
    setFechaFirma("")
    setErrorFecha(null)
    setErrorGeneral(null)
  }

  const confirmarFormalizacion = async () => {
    if (enviandoRef.current) return
    const validacion = esquemaFormalizacionConvenio.safeParse({
      loanAgreementId: convenioId,
      signedAt: fechaFirma,
    })
    if (!validacion.success) {
      const errores = erroresValidacionFormalizacionPrestamo(validacion.error)
      setErrorFecha(errores.signedAt ?? MENSAJE_FECHA_FIRMA_PRESTAMO_INVALIDA)
      return
    }

    enviandoRef.current = true
    setEnviando(true)
    setErrorFecha(null)
    setErrorGeneral(null)
    let formalizacionConfirmada: Extract<
      ResultadoFormalizacionPrestamoUI,
      { ok: true }
    > | null = null
    try {
      const resultado = await accionFormalizar({
        loanAgreementId: convenioId,
        signedAt: validacion.data.signedAt,
      })
      if (!resultado.ok) {
        if (resultado.codigo === "validacion" && resultado.errores.signedAt) {
          setErrorFecha(resultado.errores.signedAt)
        } else {
          setErrorGeneral(resultado.mensaje)
        }
        toast.error(resultado.mensaje)
        return
      }
      formalizacionConfirmada = resultado
      setDialogoAbierto(false)
      setFechaFirma("")
      setErrorFecha(null)
      setErrorGeneral(null)
      toast.success("Se formalizó el convenio de préstamo.")
    } catch {
      const mensaje =
        "No se pudo formalizar el convenio de préstamo. Inténtalo de nuevo."
      setErrorGeneral(mensaje)
      toast.error(mensaje)
    } finally {
      enviandoRef.current = false
      setEnviando(false)
    }
    if (formalizacionConfirmada) {
      onFormalizado({
        estado: formalizacionConfirmada.estado,
        signedAt: formalizacionConfirmada.signedAt,
      })
    }
  }

  return (
    <>
      <Button type="button" onClick={abrirDialogo}>
        <Check aria-hidden="true" data-icon="inline-start" />
        Formalizar convenio
      </Button>

      <Dialog
        open={dialogoAbierto}
        onOpenChange={(abierto) => {
          if (!abierto) cerrarDialogo()
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Formalizar convenio de préstamo</DialogTitle>
            <DialogDescription>
              Registra la fecha de firma para pasar el convenio de
              «Aprobado» a «Formalizado». Las obras conservarán su estado
              actual.
            </DialogDescription>
          </DialogHeader>

          <DatePicker
            id="formalizacion-fecha-firma"
            label="Fecha de firma"
            description="Fecha en que se firmó el convenio con el museo externo."
            required
            disabled={enviando}
            value={fechaFirma}
            onChange={(valor) => {
              setFechaFirma(valor)
              setErrorFecha(null)
              setErrorGeneral(null)
            }}
            error={errorFecha ?? undefined}
          />

          {errorGeneral && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {errorGeneral}
            </p>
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
              onClick={confirmarFormalizacion}
              disabled={enviando}
            >
              {enviando ? (
                <>
                  <Spinner aria-label="Formalizando" data-icon="inline-start" />
                  Formalizando…
                </>
              ) : (
                <>
                  <Check aria-hidden="true" data-icon="inline-start" />
                  Confirmar formalización
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export { AccionFormalizacion }
