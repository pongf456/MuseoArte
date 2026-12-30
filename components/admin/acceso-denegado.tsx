import Link from "next/link"
import { ShieldX } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

function AccesoDenegado() {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <h1 className="font-heading text-3xl font-semibold">Acceso denegado</h1>
      <Card role="alert" className="border border-destructive/40 ring-0">
        <CardHeader className="flex flex-row items-start gap-3">
          <ShieldX
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-destructive"
          />
          <div className="flex flex-col gap-1.5">
            <CardTitle>No tienes permiso para ver esta sección</CardTitle>
            <CardDescription>
              Tu cuenta no tiene el rol requerido para acceder a esta página del
              backoffice. Si crees que es un error, contacta al administrador.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Link href="/admin" className={buttonVariants({ variant: "outline" })}>
            Volver al panel
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}

export { AccesoDenegado }
