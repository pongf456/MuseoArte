import type { Metadata } from "next"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { SectionPlaceholder } from "@/components/admin/section-placeholder"

export const metadata: Metadata = {
  title: "Guías",
}

export default function GuiasPage() {
  return (
    <RequerirRol roles={["operator"]}>
      <SectionPlaceholder title="Guías" />
    </RequerirRol>
  )
}
