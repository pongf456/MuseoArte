import type { Metadata } from "next"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { SectionPlaceholder } from "@/components/admin/section-placeholder"

export const metadata: Metadata = {
  title: "Convenios",
}

export default function ConveniosPage() {
  return (
    <RequerirRol roles={["curator"]}>
      <SectionPlaceholder title="Convenios" />
    </RequerirRol>
  )
}
