import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

export default function VisitaAsignadaNotFound() {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="font-heading text-3xl font-semibold">
        Visita no disponible
      </h1>
      <p className="text-muted-foreground">
        La visita guiada solicitada no existe o no está asignada a tu cuenta.
      </p>
      <div>
        <Link
          href="/admin/mis-visitas"
          className={buttonVariants({ variant: "outline" })}
        >
          Volver a mis visitas
        </Link>
      </div>
    </div>
  )
}
