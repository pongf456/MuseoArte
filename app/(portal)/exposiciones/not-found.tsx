import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { INFORMACION_MUSEO } from "@/lib/portal/informacion-museo"

export default function ExposicionNotFound() {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col items-start gap-4 px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="font-heading text-3xl font-semibold sm:text-4xl">
        Exposición no encontrada
      </h1>
      <p className="text-base leading-7 text-muted-foreground">
        La exposición que buscas no existe o ya no está disponible en el
        catálogo del museo.
      </p>
      <Link
        href={INFORMACION_MUSEO.enlaces.exposiciones}
        className={buttonVariants({ variant: "outline" })}
      >
        Volver al catálogo
      </Link>
    </section>
  )
}
