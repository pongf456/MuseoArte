import type { Metadata } from "next"
import { RequerirRol } from "@/components/admin/requerir-rol"
import { SectionPlaceholder } from "@/components/admin/section-placeholder"

export const metadata: Metadata = {
  title: "Museos externos",
}

export default function MuseosExternosPage() {
  return (
    <RequerirRol roles={["curator"]}>
      <SectionPlaceholder title="Museos externos" />
    </RequerirRol>
  )
}
