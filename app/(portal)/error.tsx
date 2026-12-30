"use client"

import { useEffect } from "react"
import Link from "next/link"
import { Button, buttonVariants } from "@/components/ui/button"

export default function PortalError({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <section
      role="alert"
      className="mx-auto flex w-full max-w-3xl flex-col items-start gap-4 px-4 py-16 sm:px-6 lg:px-8"
    >
      <h1 className="font-heading text-3xl font-semibold sm:text-4xl">
        No pudimos mostrar esta página
      </h1>
      <p className="text-base leading-7 text-muted-foreground">
        Ocurrió un problema al cargar el contenido del museo. Intenta de nuevo
        en unos instantes.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => retry()}>
          Intentar de nuevo
        </Button>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Ir al inicio
        </Link>
      </div>
    </section>
  )
}
