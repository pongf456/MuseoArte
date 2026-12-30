import Link from "next/link";
import { CircleAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { INFORMACION_MUSEO } from "@/lib/portal/informacion-museo";

function EstadoErrorReservaVisitas() {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-card p-6 text-card-foreground"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-3xl font-semibold sm:text-4xl">
        No pudimos cargar la reserva de visitas guiadas
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        Ocurrió un problema al consultar las exposiciones, los tipos de entrada
        y los idiomas. Intenta de nuevo en unos minutos o vuelve al catálogo.
      </p>
      <Link
        href={INFORMACION_MUSEO.enlaces.exposiciones}
        className={buttonVariants({ variant: "outline" })}
      >
        Ir al catálogo
      </Link>
    </div>
  );
}

export { EstadoErrorReservaVisitas };
