import type { Metadata } from "next"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { SectionPlaceholder } from "@/components/admin/section-placeholder"

export const metadata: Metadata = {
  title: "Ubicaciones",
}

export default function UbicacionesPage() {
  return (
    <RequerirRol roles={["curator", "inventory_manager"]}>
      <SectionPlaceholder title="Ubicaciones" />
    </RequerirRol>
  )
}
