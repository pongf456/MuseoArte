import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

export default function AdminNotFound() {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="font-heading text-3xl font-semibold">
        Página no encontrada
      </h1>
      <p className="text-muted-foreground">
        La dirección solicitada no existe dentro del backoffice.
      </p>
      <div>
        <Link href="/admin" className={buttonVariants({ variant: "outline" })}>
          Volver al panel
        </Link>
      </div>
    </div>
  )
}
