import type { Metadata } from "next"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { SectionPlaceholder } from "@/components/admin/section-placeholder"

export const metadata: Metadata = {
  title: "Taquilla",
}

export default function TaquillaPage() {
  return (
    <RequerirRol roles={["operator"]}>
      <SectionPlaceholder title="Taquilla" />
    </RequerirRol>
  )
}
