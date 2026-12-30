import type { Metadata } from "next"
import type { ReactNode } from "react"
import { PortalFooter } from "@/components/portal/portal-footer"
import { PortalHeader } from "@/components/portal/portal-header"
import { INFORMACION_MUSEO } from "@/lib/portal/informacion-museo"

export const metadata: Metadata = {
  title: {
    default: INFORMACION_MUSEO.nombre,
    template: `%s | ${INFORMACION_MUSEO.nombre}`,
  },
  description: INFORMACION_MUSEO.descripcionCorta,
}

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-background">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        Saltar al contenido principal
      </a>
      <PortalHeader />
      <main id="contenido" className="flex-1">
        {children}
      </main>
      <PortalFooter />
    </div>
  )
}
