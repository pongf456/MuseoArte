import type { Metadata } from "next"
import { SectionPlaceholder } from "@/components/admin/section-placeholder"

export const metadata: Metadata = {
  title: "Exposiciones",
}

export default function ExposicionesPage() {
  return <SectionPlaceholder title="Exposiciones" />
}
