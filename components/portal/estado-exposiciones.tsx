import Link from "next/link"
import { CircleAlert, ImageOff } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { INFORMACION_MUSEO } from "@/lib/portal/informacion-museo"

function EstadoVacioExposiciones() {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed bg-card p-6 text-card-foreground">
      <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
        <ImageOff aria-hidden="true" className="size-5" />
      </span>
      <h3 className="font-heading text-2xl font-semibold">
        Exposiciones en preparación
      </h3>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        No hay exposiciones destacadas disponibles por el momento. Cuando
        anunciemos una nueva exposición temporal, aparecerá aquí.
      </p>
      <Link
        href={INFORMACION_MUSEO.enlaces.exposiciones}
        className={buttonVariants({ variant: "outline" })}
      >
        Explorar el catálogo
      </Link>
    </div>
  )
}

function EstadoErrorExposiciones() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h3 className="font-heading text-2xl font-semibold">
        No pudimos cargar las exposiciones destacadas
      </h3>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar la programación del museo. Intenta de
        nuevo en unos minutos o revisa el catálogo completo.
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

export { EstadoErrorExposiciones, EstadoVacioExposiciones }
