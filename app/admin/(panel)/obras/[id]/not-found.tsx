import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

export default function ObraNotFound() {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="font-heading text-3xl font-semibold">
        Obra no disponible
      </h1>
      <p className="text-muted-foreground">
        La obra solicitada ya no está disponible en el inventario del museo.
      </p>
      <div>
        <Link
          href="/admin/obras"
          className={buttonVariants({ variant: "outline" })}
        >
          Volver a obras
        </Link>
      </div>
    </div>
  )
}
