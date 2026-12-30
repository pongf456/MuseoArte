import type { Metadata } from "next"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { SectionPlaceholder } from "@/components/admin/section-placeholder"

export const metadata: Metadata = {
  title: "Mi horario",
}

export default function MiHorarioPage() {
  return (
    <RequerirRol roles={["guide"]}>
      <SectionPlaceholder title="Mi horario" />
    </RequerirRol>
  )
}
