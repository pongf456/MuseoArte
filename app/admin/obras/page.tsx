import type { Metadata } from "next"
import { SectionPlaceholder } from "@/components/admin/section-placeholder"

export const metadata: Metadata = {
  title: "Obras",
}

export default function ObrasPage() {
  return <SectionPlaceholder title="Obras" />
}
