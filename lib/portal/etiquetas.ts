import type {
  TipoExposicion,
  TipoObra,
} from "@/modules/catalogo/domain/exposicion"

export const ETIQUETAS_TIPO_EXPOSICION: Record<TipoExposicion, string> = {
  permanent: "Permanente",
  temporary: "Temporal",
}

export const ETIQUETAS_TIPO_OBRA: Record<TipoObra, string> = {
  painting: "Pintura",
  sculpture: "Escultura",
  photography: "Fotografía",
}
