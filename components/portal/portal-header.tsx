import Link from "next/link"
import { INFORMACION_MUSEO } from "@/lib/portal/informacion-museo"

function PortalHeader() {
  const { nombre, navegacion } = INFORMACION_MUSEO

  return (
    <header className="border-b bg-background/95 print:hidden">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
        <Link
          href={INFORMACION_MUSEO.enlaces.inicio}
          className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="font-heading text-2xl font-semibold leading-none tracking-tight text-primary">
            {nombre}
          </span>
        </Link>
        <nav aria-label="Navegación principal">
          <ul className="flex flex-wrap items-center gap-1">
            {navegacion.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {item.etiqueta}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}

export { PortalHeader }
