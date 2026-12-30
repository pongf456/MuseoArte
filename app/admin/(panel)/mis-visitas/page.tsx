import type { Metadata } from "next"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { SectionPlaceholder } from "@/components/admin/section-placeholder"

export const metadata: Metadata = {
  title: "Mis visitas",
}

export default function MisVisitasPage() {
  return (
    <RequerirRol roles={["guide"]}>
      <SectionPlaceholder title="Mis visitas" />
    </RequerirRol>
  )
}
