"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { CircleAlert, Trash2Icon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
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
import { Spinner } from "@/components/ui/spinner"
import type { ResultadoEliminarObraUI } from "./tipos"

type EliminarObraProps = {
  obra: { id: number; name: string }
  accionEliminar: (id: unknown) => Promise<ResultadoEliminarObraUI>
}

function EliminarObra({ obra, accionEliminar }: EliminarObraProps) {
  const router = useRouter()
  const [abierto, setAbierto] = useState(false)
  const [eliminando, setEliminando] = useState(false)
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null)
  const eliminandoRef = useRef(false)

  const cerrar = () => {
    if (eliminandoRef.current) return
    setAbierto(false)
    setErrorEliminar(null)
  }

  const confirmar = async () => {
    if (eliminandoRef.current) return
    eliminandoRef.current = true
    setEliminando(true)
    setErrorEliminar(null)
    try {
      const resultado = await accionEliminar(obra.id)
      if (!resultado.ok) {
        if (resultado.codigo === "no_encontrado") {
          setAbierto(false)
          toast.error(resultado.mensaje)
          router.push("/admin/obras")
          return
        }
        setErrorEliminar(resultado.mensaje)
        return
      }
      setAbierto(false)
      toast.success(`Se eliminó «${obra.name}».`)
      router.push("/admin/obras")
      router.refresh()
    } catch {
      setErrorEliminar("No se pudo eliminar la obra. Inténtalo de nuevo.")
    } finally {
      eliminandoRef.current = false
      setEliminando(false)
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        onClick={() => setAbierto(true)}
      >
        <Trash2Icon aria-hidden="true" data-icon="inline-start" />
        Eliminar obra
      </Button>

      {abierto && (
        <AlertDialog
          open
          onOpenChange={(nuevoAbierto) => {
            if (!nuevoAbierto) cerrar()
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Eliminar obra</AlertDialogTitle>
              <AlertDialogDescription>
                ¿Eliminar «{obra.name}»? Esta acción no se puede deshacer.
                También se quitarán sus asignaciones a exposiciones. No se
                permite si la obra pertenece a un préstamo.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {errorEliminar && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                <CircleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>{errorEliminar}</span>
              </div>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={eliminando}>
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                type="button"
                variant="destructive"
                onClick={confirmar}
                disabled={eliminando}
              >
                {eliminando ? (
                  <>
                    <Spinner aria-label="Eliminando" data-icon="inline-start" />
                    Eliminando…
                  </>
                ) : (
                  "Eliminar"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  )
}

export { EliminarObra }
