import type { Metadata } from "next"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { SectionPlaceholder } from "@/components/admin/section-placeholder"

export const metadata: Metadata = {
  title: "Exposiciones",
}

export default function ExposicionesPage() {
  return (
    <RequerirRol roles={["curator"]}>
      <SectionPlaceholder title="Exposiciones" />
    </RequerirRol>
  )
}
