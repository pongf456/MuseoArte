import Link from "next/link"
import { CircleAlert, Palette } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { INFORMACION_MUSEO } from "@/lib/portal/informacion-museo"

function EstadoSinObras() {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed bg-card p-6 text-card-foreground">
      <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
        <Palette aria-hidden="true" className="size-5" />
      </span>
      <h3 className="font-heading text-2xl font-semibold">
        Esta exposición aún no tiene obras asociadas
      </h3>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Estamos preparando la selección artística de esta exposición. Vuelve a
        consultarla pronto para descubrir sus obras.
      </p>
    </div>
  )
}

function EstadoErrorDetalleExposicion() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h1 className="font-heading text-3xl font-semibold sm:text-4xl">
        No pudimos cargar la exposición
      </h1>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar los detalles de la exposición. Intenta
        de nuevo en unos minutos o vuelve al catálogo.
      </p>
      <Link
        href={INFORMACION_MUSEO.enlaces.exposiciones}
        className={buttonVariants({ variant: "outline" })}
      >
        Ir al catálogo
      </Link>
    </div>
  )
}

export { EstadoErrorDetalleExposicion, EstadoSinObras }
