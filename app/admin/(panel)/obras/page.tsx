import type { Metadata } from "next"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { SectionPlaceholder } from "@/components/admin/section-placeholder"

export const metadata: Metadata = {
  title: "Obras",
}

export default function ObrasPage() {
  return (
    <RequerirRol roles={["inventory_manager"]}>
      <SectionPlaceholder title="Obras" />
    </RequerirRol>
  )
}
