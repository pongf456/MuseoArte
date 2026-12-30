"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { PencilIcon } from "lucide-react"
import { toast } from "sonner"
import type {
  DatosObraFormulario,
  ObraResumenDTO,
  UbicacionDTO,
} from "@/modules/inventario/application"
import type { MuseoExternoDTO } from "@/modules/convenios/application"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FormularioObra } from "./formulario-obra"
import type { ResultadoActualizarObraUI } from "./tipos"

type EditarObraProps = {
  obra: ObraResumenDTO
  ubicaciones: UbicacionDTO[]
  museosExternos: MuseoExternoDTO[]
  accionActualizar: (datos: unknown) => Promise<ResultadoActualizarObraUI>
}

function EditarObra({
  obra,
  ubicaciones,
  museosExternos,
  accionActualizar,
}: EditarObraProps) {
  const router = useRouter()
  const [abierto, setAbierto] = useState(false)

  const valoresIniciales: Partial<DatosObraFormulario> = {
    name: obra.name,
    author: obra.author,
    type: obra.type,
    artisticMovement: obra.artisticMovement,
    conservationStatus: obra.conservationStatus,
    creationYear: obra.creationYear,
    displayDate: obra.displayDate ?? "",
    insuredValue: obra.insuredValue,
    isOwned: obra.isOwned,
    locationId: obra.location.id,
    ownerMuseumId: obra.ownerMuseum?.id ?? null,
  }

  const manejarGuardado = (actualizada: ObraResumenDTO) => {
    setAbierto(false)
    toast.success(`Se actualizó «${actualizada.name}».`)
    router.refresh()
  }

  const manejarNoEncontrado = (mensaje: string) => {
    setAbierto(false)
    toast.error(mensaje)
    router.push("/admin/obras")
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setAbierto(true)}
      >
        <PencilIcon aria-hidden="true" data-icon="inline-start" />
        Editar obra
      </Button>

      {abierto && (
        <Dialog
          open
          onOpenChange={(nuevoAbierto) => {
            if (!nuevoAbierto) setAbierto(false)
          }}
        >
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Editar obra</DialogTitle>
              <DialogDescription>
                Actualiza los datos de la obra. La ubicación es obligatoria y
                la propiedad debe corresponder a obra propia o prestada.
              </DialogDescription>
            </DialogHeader>
            <FormularioObra
              ubicaciones={ubicaciones}
              museosExternos={museosExternos}
              valoresIniciales={valoresIniciales}
              textoGuardar="Guardar cambios"
              mensajeErrorFallback="No se pudo actualizar la obra. Inténtalo de nuevo."
              accionGuardar={(datos) =>
                accionActualizar({
                  ...(datos as Record<string, unknown>),
                  id: obra.id,
                })
              }
              onNoEncontrado={manejarNoEncontrado}
              onGuardado={manejarGuardado}
              onCancelar={() => setAbierto(false)}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

export { EditarObra }
