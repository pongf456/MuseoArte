import type { Metadata } from "next"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { SectionPlaceholder } from "@/components/admin/section-placeholder"

export const metadata: Metadata = {
  title: "Visitas guiadas",
}

export default function VisitasGuiadasPage() {
  return (
    <RequerirRol roles={["operator"]}>
      <SectionPlaceholder title="Visitas guiadas" />
    </RequerirRol>
  )
}
