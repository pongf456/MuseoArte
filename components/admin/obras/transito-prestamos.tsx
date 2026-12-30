"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"
import { Truck } from "lucide-react"
import type { ItemPrestamoPendienteDTO } from "@/modules/convenios/application"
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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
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
import { formatearFecha } from "@/lib/portal/formato"
import type { ResultadoRegistrarTransitoObraUI } from "./tipos"

type TransitoPrestamosProps = {
  itemsIniciales: ItemPrestamoPendienteDTO[]
  accionRegistrar: (datos: unknown) => Promise<ResultadoRegistrarTransitoObraUI>
}

const CODIGOS_ITEM_INVALIDO = [
  "no_encontrado",
  "convenio_no_formalizado",
  "item_no_solicitado",
] as const

function TransitoPrestamos({
  itemsIniciales,
  accionRegistrar,
}: TransitoPrestamosProps) {
  const [items, setItems] = useState<ItemPrestamoPendienteDTO[]>(() => [
    ...itemsIniciales,
  ])
  const [itemSeleccionado, setItemSeleccionado] =
    useState<ItemPrestamoPendienteDTO | null>(null)
  const [enviando, setEnviando] = useState(false)
  const enviandoRef = useRef(false)

  const cerrarDialogo = () => {
    if (enviandoRef.current) return
    setItemSeleccionado(null)
  }

  const confirmarTransito = async () => {
    if (!itemSeleccionado || enviandoRef.current) return
    const objetivo = itemSeleccionado
    enviandoRef.current = true
    setEnviando(true)
    try {
      const resultado = await accionRegistrar({
        loanAgreementId: objetivo.loanAgreementId,
        artworkId: objetivo.artworkId,
      })
      if (!resultado.ok) {
        if (
          CODIGOS_ITEM_INVALIDO.includes(
            resultado.codigo as (typeof CODIGOS_ITEM_INVALIDO)[number],
          )
        ) {
          setItems((actuales) =>
            actuales.filter(
              (item) =>
                item.loanAgreementId !== objetivo.loanAgreementId ||
                item.artworkId !== objetivo.artworkId,
            ),
          )
        }
        setItemSeleccionado(null)
        toast.error(resultado.mensaje)
        return
      }
      setItems((actuales) =>
        actuales.filter(
          (item) =>
            item.loanAgreementId !== objetivo.loanAgreementId ||
            item.artworkId !== objetivo.artworkId,
        ),
      )
      setItemSeleccionado(null)
      toast.success(`Se registró en tránsito «${objetivo.artworkName}».`)
    } catch {
      setItemSeleccionado(null)
      toast.error(
        "No se pudo registrar el tránsito del ítem de préstamo. Inténtalo de nuevo.",
      )
    } finally {
      enviandoRef.current = false
      setEnviando(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Truck aria-hidden="true" className="size-4 text-primary" />
          Tránsito de obras prestadas
        </CardTitle>
        <CardDescription>
          Ítems solicitados de convenios formalizados pendientes de registrar
          en tránsito.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        {items.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Truck aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>No hay obras pendientes de tránsito</EmptyTitle>
              <EmptyDescription>
                Cuando un convenio formalizado tenga ítems solicitados,
                aparecerán aquí para registrarlos en tránsito.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table>
            <TableCaption className="sr-only">
              Ítems de préstamo solicitados de convenios formalizados
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col" className="px-4">
                  Obra
                </TableHead>
                <TableHead scope="col" className="px-4">
                  Convenio
                </TableHead>
                <TableHead scope="col" className="px-4">
                  Exposición
                </TableHead>
                <TableHead scope="col" className="px-4">
                  Vigencia
                </TableHead>
                <TableHead scope="col" className="px-4 text-right">
                  Acción
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={`${item.loanAgreementId}:${item.artworkId}`}>
                  <TableCell className="px-4 whitespace-normal">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{item.artworkName}</span>
                      <span className="text-xs text-muted-foreground">
                        {item.artworkAuthor}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 whitespace-normal">
                    <div className="flex flex-col gap-0.5">
                      <span>{`Convenio #${item.loanAgreementId}`}</span>
                      <span className="text-xs text-muted-foreground">
                        {item.externalMuseumName}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 whitespace-normal">
                    {item.exhibitionTitle}
                  </TableCell>
                  <TableCell className="px-4 whitespace-normal">
                    <div className="flex flex-col gap-0.5">
                      <span>{`${formatearFecha(item.startDate)} – ${formatearFecha(item.endDate)}`}</span>
                      <Badge variant="secondary" className="w-fit">
                        Solicitado
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Registrar tránsito de ${item.artworkName}`}
                      onClick={() => setItemSeleccionado(item)}
                    >
                      <Truck aria-hidden="true" data-icon="inline-start" />
                      Registrar tránsito
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <AlertDialog
        open={Boolean(itemSeleccionado)}
        onOpenChange={(abierto) => {
          if (!abierto) cerrarDialogo()
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Registrar tránsito</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Registrar en tránsito «{itemSeleccionado?.artworkName}» del
              convenio #{itemSeleccionado?.loanAgreementId}? La obra pasará a
              estado «En tránsito».
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={enviando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              type="button"
              onClick={confirmarTransito}
              disabled={enviando}
            >
              {enviando ? (
                <>
                  <Spinner aria-label="Registrando" data-icon="inline-start" />
                  Registrando…
                </>
              ) : (
                "Registrar tránsito"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}

export { TransitoPrestamos }
