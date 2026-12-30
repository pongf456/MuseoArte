import Link from "next/link"
import {
  ArrowRight,
  CalendarCheck,
  Palette,
  Ticket,
  type LucideIcon,
} from "lucide-react"
import { INFORMACION_MUSEO } from "@/lib/portal/informacion-museo"

type Acceso = {
  href: string
  titulo: string
  descripcion: string
  accion: string
  icono: LucideIcon
}

function AccesosPrincipales() {
  const { enlaces } = INFORMACION_MUSEO

  const accesos: Acceso[] = [
    {
      href: enlaces.exposiciones,
      titulo: "Explora el catálogo",
      descripcion:
        "Conoce las exposiciones permanentes y temporales que ofrece el museo.",
      accion: "Ver exposiciones",
      icono: Palette,
    },
    {
      href: enlaces.comprarEntradas,
      titulo: "Compra tus entradas",
      descripcion:
        "Asegura tu ingreso al museo y consulta las tarifas disponibles.",
      accion: "Comprar entradas",
      icono: Ticket,
    },
    {
      href: enlaces.reservarVisitas,
      titulo: "Reserva una visita guiada",
      descripcion:
        "Recorre las exposiciones con el acompañamiento de nuestros guías.",
      accion: "Reservar visita",
      icono: CalendarCheck,
    },
  ]

  return (
    <section
      aria-labelledby="accesos-principales"
      className="border-b bg-background"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-12 sm:px-6 lg:px-8">
        <h2
          id="accesos-principales"
          className="font-heading text-3xl font-semibold sm:text-4xl"
        >
          Planifica tu visita
        </h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {accesos.map((acceso) => {
            const Icono = acceso.icono
            return (
              <li key={acceso.href}>
                <Link
                  href={acceso.href}
                  className="group flex h-full flex-col gap-3 rounded-xl border bg-card p-5 text-card-foreground outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
                    <Icono aria-hidden="true" className="size-5" />
                  </span>
                  <span className="font-heading text-xl font-semibold">
                    {acceso.titulo}
                  </span>
                  <span className="text-sm leading-6 text-muted-foreground">
                    {acceso.descripcion}
                  </span>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-medium text-primary">
                    {acceso.accion}
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

export { AccesosPrincipales }
