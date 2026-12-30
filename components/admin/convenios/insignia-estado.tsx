import {
  ETIQUETAS_ESTADO_CONVENIO,
  ETIQUETAS_ESTADO_ITEM_PRESTAMO,
  type EstadoConvenio,
  type EstadoItemPrestamo,
} from "@/modules/convenios/domain"
import { Badge } from "@/components/ui/badge"

type VarianteBadge = "default" | "secondary" | "destructive" | "outline"

type EstiloEstado = {
  variant: VarianteBadge
  className?: string
}

// Colores semánticos centralizados para reutilizar en las historias de convenios.
export const ESTILOS_ESTADO_CONVENIO: Record<EstadoConvenio, EstiloEstado> = {
  requested: { variant: "secondary" },
  approved: {
    variant: "outline",
    className: "border-transparent bg-accent text-accent-foreground",
  },
  rejected: { variant: "destructive" },
  formalized: {
    variant: "outline",
    className: "border-transparent bg-success text-success-foreground",
  },
  closed: { variant: "outline" },
}

export const ESTILOS_ESTADO_ITEM_PRESTAMO: Record<
  EstadoItemPrestamo,
  EstiloEstado
> = {
  requested: { variant: "secondary" },
  in_transit: {
    variant: "outline",
    className: "border-transparent bg-accent text-accent-foreground",
  },
  received: { variant: "default" },
  verified: {
    variant: "outline",
    className: "border-transparent bg-success text-success-foreground",
  },
  returned: { variant: "outline" },
  rejected: { variant: "destructive" },
}

function InsigniaEstadoConvenio({ estado }: { estado: EstadoConvenio }) {
  const estilo = ESTILOS_ESTADO_CONVENIO[estado]
  return (
    <Badge variant={estilo.variant} className={estilo.className}>
      {ETIQUETAS_ESTADO_CONVENIO[estado]}
    </Badge>
  )
}

function InsigniaEstadoItemPrestamo({
  estado,
}: {
  estado: EstadoItemPrestamo
}) {
  const estilo = ESTILOS_ESTADO_ITEM_PRESTAMO[estado]
  return (
    <Badge variant={estilo.variant} className={estilo.className}>
      {ETIQUETAS_ESTADO_ITEM_PRESTAMO[estado]}
    </Badge>
  )
}

export { InsigniaEstadoConvenio, InsigniaEstadoItemPrestamo }
