import type { Metadata } from "next"
import { AccesoDenegado } from "@/components/admin/acceso-denegado"

export const metadata: Metadata = {
  title: "Acceso denegado",
}

export default function AccesoDenegadoPage() {
  return <AccesoDenegado />
}
