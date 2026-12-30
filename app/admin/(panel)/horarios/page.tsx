import type { Metadata } from "next"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { SectionPlaceholder } from "@/components/admin/section-placeholder"

export const metadata: Metadata = {
  title: "Horarios",
}

export default function HorariosPage() {
  return (
    <RequerirRol roles={["operator"]}>
      <SectionPlaceholder title="Horarios" />
    </RequerirRol>
  )
}
