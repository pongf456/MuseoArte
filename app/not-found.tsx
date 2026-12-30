import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex max-w-xl flex-col items-center gap-4">
        <p className="text-sm font-medium text-primary">404</p>
        <h1 className="font-heading text-4xl font-semibold">
          Página no encontrada
        </h1>
        <p className="text-muted-foreground">
          No encontramos la página que buscas en MuseoArte.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            Ir al inicio
          </Link>
          <Link href="/admin" className={buttonVariants({ variant: "default" })}>
            Ir al backoffice
          </Link>
        </div>
      </div>
    </main>
  )
}
