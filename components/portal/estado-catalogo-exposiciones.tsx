import Link from "next/link"
import { CircleAlert, ImageOff, SearchX } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { INFORMACION_MUSEO } from "@/lib/portal/informacion-museo"

function EstadoCatalogoVacio() {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed bg-card p-6 text-card-foreground">
      <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
        <ImageOff aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        Aún no hay exposiciones publicadas
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        El museo está preparando su próxima programación. Vuelve a visitarnos
        pronto para conocer las exposiciones permanentes y temporales.
      </p>
    </div>
  )
}

function EstadoSinResultados() {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed bg-card p-6 text-card-foreground">
      <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
        <SearchX aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No encontramos exposiciones
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Prueba con otro título o cambia el tipo de exposición para ver más
        resultados.
      </p>
      <Link
        href={INFORMACION_MUSEO.enlaces.exposiciones}
        className={buttonVariants({ variant: "outline" })}
      >
        Limpiar filtros
      </Link>
    </div>
  )
}

function EstadoErrorCatalogo() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-2xl font-semibold">
        No pudimos cargar el catálogo de exposiciones
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar las exposiciones del museo. Intenta de
        nuevo en unos minutos o vuelve al inicio.
      </p>
      <Link
        href={INFORMACION_MUSEO.enlaces.inicio}
        className={buttonVariants({ variant: "outline" })}
      >
        Ir al inicio
      </Link>
    </div>
  )
}

export { EstadoCatalogoVacio, EstadoErrorCatalogo, EstadoSinResultados }
