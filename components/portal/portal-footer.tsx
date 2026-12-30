import Link from "next/link"
import { INFORMACION_MUSEO } from "@/lib/portal/informacion-museo"

function PortalFooter() {
  const { nombre, nombreCompleto, eslogan, direccion, ciudad, telefono, correo, enlaces } =
    INFORMACION_MUSEO

  const telefonoHref = `tel:${telefono.replace(/[^\d+]/g, "")}`
  const enlacesPie = [
    { etiqueta: "Inicio", href: enlaces.inicio },
    { etiqueta: "Exposiciones", href: enlaces.exposiciones },
    { etiqueta: "Comprar entradas", href: enlaces.comprarEntradas },
    { etiqueta: "Visitas guiadas", href: enlaces.reservarVisitas },
    { etiqueta: "Consultar reserva", href: enlaces.consultarReserva },
  ]

  return (
    <footer className="border-t bg-secondary/40 print:hidden">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
        <div className="flex flex-col gap-2">
          <p className="font-heading text-xl font-semibold text-primary">
            {nombre}
          </p>
          <p className="text-sm leading-6 text-muted-foreground">
            {nombreCompleto}. {eslogan}.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="font-heading text-lg font-semibold">Explora</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {enlacesPie.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded-md text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {item.etiqueta}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="font-heading text-lg font-semibold">Contacto</h2>
          <address className="flex flex-col gap-1 text-sm not-italic text-muted-foreground">
            <span>{direccion}</span>
            <span>{ciudad}</span>
            <a
              href={telefonoHref}
              className="w-fit rounded-md outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {telefono}
            </a>
            <a
              href={`mailto:${correo}`}
              className="w-fit rounded-md outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {correo}
            </a>
          </address>
        </div>
      </div>
      <div className="border-t px-4 py-4 text-center text-xs text-muted-foreground">
        {nombre} · {nombreCompleto}
      </div>
    </footer>
  )
}

export { PortalFooter }
