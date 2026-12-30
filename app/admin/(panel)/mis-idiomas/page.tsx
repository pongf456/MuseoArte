import type { Metadata } from "next"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { SectionPlaceholder } from "@/components/admin/section-placeholder"

export const metadata: Metadata = {
  title: "Mis idiomas",
}

export default function MisIdiomasPage() {
  return (
    <RequerirRol roles={["guide"]}>
      <SectionPlaceholder title="Mis idiomas" />
    </RequerirRol>
  )
}
