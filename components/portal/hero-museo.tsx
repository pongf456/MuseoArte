import Link from "next/link"
import { Clock } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { INFORMACION_MUSEO } from "@/lib/portal/informacion-museo"

function HeroMuseo() {
  const { nombre, eslogan, descripcionCorta, horario, enlaces } =
    INFORMACION_MUSEO

  return (
    <section className="border-b bg-secondary/40">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[minmax(0,1.4fr)_minmax(16rem,1fr)] md:items-center md:py-20 lg:px-8">
        <div className="flex flex-col gap-5">
          <h1 className="font-heading text-5xl font-semibold leading-none tracking-tight sm:text-6xl lg:text-7xl">
            {nombre}
          </h1>
          <p className="max-w-2xl font-heading text-2xl leading-snug text-primary sm:text-3xl">
            {eslogan}
          </p>
          <p className="max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
            {descripcionCorta}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href={enlaces.comprarEntradas}
              className={buttonVariants({ size: "lg" })}
            >
              Comprar entradas
            </Link>
            <Link
              href={enlaces.reservarVisitas}
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              Reservar visita guiada
            </Link>
          </div>
        </div>

        <aside
          aria-labelledby="horario-visita"
          className="flex flex-col gap-4 rounded-xl border bg-card p-5 text-card-foreground sm:p-6"
        >
          <div className="flex items-center gap-2">
            <Clock aria-hidden="true" className="size-5 text-primary" />
            <h2
              id="horario-visita"
              className="font-heading text-2xl font-semibold"
            >
              Horario de visita
            </h2>
          </div>
          <dl className="flex flex-col gap-3">
            {horario.map((item) => (
              <div
                key={item.dias}
                className="flex flex-col gap-0.5 border-b pb-3 last:border-b-0 last:pb-0"
              >
                <dt className="text-sm font-medium">{item.dias}</dt>
                <dd className="text-sm text-muted-foreground">{item.horas}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </section>
  )
}

export { HeroMuseo }
