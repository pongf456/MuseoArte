import { Skeleton } from "@/components/ui/skeleton"

function EsqueletoDetalleExposicion() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-10">
      <span className="sr-only">Cargando detalle de la exposición…</span>
      <div
        className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)]"
        aria-hidden="true"
      >
        <div className="flex flex-col gap-4">
          <Skeleton className="h-5 w-20 rounded-4xl" />
          <Skeleton className="h-10 w-4/5" />
          <Skeleton className="h-4 w-52" />
          <Skeleton className="h-4 w-36" />
        </div>
        <div className="flex flex-col gap-4 rounded-xl border bg-card p-5">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      </div>
      <div className="flex flex-col gap-5" aria-hidden="true">
        <Skeleton className="h-8 w-56" />
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="flex flex-col gap-3 rounded-xl border bg-card p-5"
            >
              <Skeleton className="h-5 w-20 rounded-4xl" />
              <Skeleton className="h-6 w-4/5" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export { EsqueletoDetalleExposicion }
