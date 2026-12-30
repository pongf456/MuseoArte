import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

export default function ExposicionNotFound() {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="font-heading text-3xl font-semibold">
        Exposición no disponible
      </h1>
      <p className="text-muted-foreground">
        La exposición solicitada ya no está disponible en el catálogo del museo.
      </p>
      <div>
        <Link
          href="/admin/exposiciones"
          className={buttonVariants({ variant: "outline" })}
        >
          Volver a exposiciones
        </Link>
      </div>
    </div>
  )
}
