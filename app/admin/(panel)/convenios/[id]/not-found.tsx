import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

export default function ConvenioNotFound() {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="font-heading text-3xl font-semibold">
        Convenio no disponible
      </h1>
      <p className="text-muted-foreground">
        El convenio de préstamo solicitado no existe o ya no está disponible.
      </p>
      <div>
        <Link
          href="/admin/convenios"
          className={buttonVariants({ variant: "outline" })}
        >
          Volver a convenios
        </Link>
      </div>
    </div>
  )
}
