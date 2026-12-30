"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"
import { Check, X } from "lucide-react"
import type {
  EstadoItemPrestamo,
  RespuestaSolicitudPrestamo,
} from "@/modules/convenios/domain"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import type { ResultadoRespuestaPrestamoUI } from "./tipos"

type OpcionRespuesta = {
  valor: RespuestaSolicitudPrestamo
  titulo: string
  descripcion: string
  consecuencia: string
}

const OPCIONES: readonly OpcionRespuesta[] = [
  {
    valor: "approved",
    titulo: "Aprobar solicitud",
    descripcion: "El museo externo aprueba el préstamo solicitado.",
    consecuencia:
      "El convenio pasará a estado «Aprobado» y las obras permanecerán en estado «Solicitado».",
  },
  {
    valor: "rejected",
    titulo: "Rechazar solicitud",
    descripcion: "El museo externo rechaza el préstamo solicitado.",
    consecuencia:
      "El convenio y todas sus obras pasarán a estado «Rechazado». El convenio no admitirá más acciones.",
  },
]

type AccionRespuestaSolicitudProps = {
  convenioId: number
  cantidadObras: number
  accionResponder: (datos: unknown) => Promise<ResultadoRespuestaPrestamoUI>
  onRespondido: (resultado: {
    estado: RespuestaSolicitudPrestamo
    estadoItems: EstadoItemPrestamo
  }) => void
}

function AccionRespuestaSolicitud({
  convenioId,
  cantidadObras,
  accionResponder,
  onRespondido,
}: AccionRespuestaSolicitudProps) {
  const [dialogoAbierto, setDialogoAbierto] = useState(false)
  const [decision, setDecision] = useState<RespuestaSolicitudPrestamo | null>(
    null,
  )
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const enviandoRef = useRef(false)

  const opcionSeleccionada = OPCIONES.find(
    (opcion) => opcion.valor === decision,
  )

  const abrirDialogo = () => {
    setDecision(null)
    setError(null)
    setDialogoAbierto(true)
  }

  const cerrarDialogo = () => {
    if (enviandoRef.current) return
    setDialogoAbierto(false)
    setDecision(null)
    setError(null)
  }

  const confirmarRespuesta = async () => {
    if (!decision || enviandoRef.current) return
    const decisionTomada = decision
    enviandoRef.current = true
    setEnviando(true)
    setError(null)
    let respuestaConfirmada: Extract<
      ResultadoRespuestaPrestamoUI,
      { ok: true }
    > | null = null
    try {
      const resultado = await accionResponder({
        loanAgreementId: convenioId,
        respuesta: decisionTomada,
      })
      if (!resultado.ok) {
        setError(resultado.mensaje)
        toast.error(resultado.mensaje)
        return
      }
      respuestaConfirmada = resultado
      setDialogoAbierto(false)
      setDecision(null)
      toast.success(
        decisionTomada === "approved"
          ? "Se registró la aprobación del convenio."
          : "Se registró el rechazo del convenio.",
      )
    } catch {
      const mensaje =
        "No se pudo registrar la respuesta del convenio. Inténtalo de nuevo."
      setError(mensaje)
      toast.error(mensaje)
    } finally {
      enviandoRef.current = false
      setEnviando(false)
    }
    if (respuestaConfirmada) {
      onRespondido({
        estado: respuestaConfirmada.estado,
        estadoItems: respuestaConfirmada.estadoItems,
      })
    }
  }

  return (
    <>
      <Button type="button" onClick={abrirDialogo}>
        <Check aria-hidden="true" data-icon="inline-start" />
        Registrar respuesta
      </Button>

      <Dialog
        open={dialogoAbierto}
        onOpenChange={(abierto) => {
          if (!abierto) cerrarDialogo()
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Registrar respuesta del museo externo</DialogTitle>
            <DialogDescription>
              {cantidadObras === 1
                ? "Decide si el museo externo aprueba o rechaza la solicitud con 1 obra."
                : cantidadObras === 0
                  ? "Decide si el museo externo aprueba o rechaza la solicitud."
                  : `Decide si el museo externo aprueba o rechaza la solicitud con ${cantidadObras} obras.`}
            </DialogDescription>
          </DialogHeader>

          <FieldSet>
            <FieldLegend>Respuesta</FieldLegend>
            <Field>
              <RadioGroup
                name="respuesta-solicitud-prestamo"
                value={decision}
                onValueChange={(valor) =>
                  setDecision(valor as RespuestaSolicitudPrestamo)
                }
                disabled={enviando}
                className="gap-2"
              >
                {OPCIONES.map((opcion) => (
                  <label
                    key={opcion.valor}
                    className="flex cursor-pointer items-start gap-3 rounded-lg border border-input p-3 transition-colors hover:bg-muted/50 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50"
                  >
                    <RadioGroupItem value={opcion.valor} className="mt-0.5" />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium">
                        {opcion.titulo}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {opcion.descripcion}
                      </span>
                    </span>
                  </label>
                ))}
              </RadioGroup>
              <FieldDescription>
                La respuesta aplica al convenio completo; no se puede rechazar
                una obra de forma individual.
              </FieldDescription>
            </Field>
          </FieldSet>

          {opcionSeleccionada && (
            <div
              role="status"
              className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm text-foreground"
            >
              <span className="font-medium">Consecuencia: </span>
              {opcionSeleccionada.consecuencia}
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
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
              variant={decision === "rejected" ? "destructive" : "default"}
              onClick={confirmarRespuesta}
              disabled={!decision || enviando}
            >
              {enviando ? (
                <>
                  <Spinner aria-label="Registrando" data-icon="inline-start" />
                  Registrando…
                </>
              ) : decision === "approved" ? (
                <>
                  <Check aria-hidden="true" data-icon="inline-start" />
                  Aprobar solicitud
                </>
              ) : decision === "rejected" ? (
                <>
                  <X aria-hidden="true" data-icon="inline-start" />
                  Rechazar solicitud
                </>
              ) : (
                "Confirmar respuesta"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export { AccionRespuestaSolicitud }
