import type { Metadata } from "next"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { SectionPlaceholder } from "@/components/admin/section-placeholder"

export const metadata: Metadata = {
  title: "Reservas",
}

export default function ReservasPage() {
  return (
    <RequerirRol roles={["operator"]}>
      <SectionPlaceholder title="Reservas" />
    </RequerirRol>
  )
}
