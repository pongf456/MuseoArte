import { Skeleton } from "@/components/ui/skeleton"

function EsqueletoExposiciones() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Cargando exposiciones destacadas…</span>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="flex flex-col gap-4 rounded-xl border bg-card p-5"
          >
            <Skeleton className="h-5 w-20 rounded-4xl" />
            <Skeleton className="h-6 w-4/5" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="mt-auto h-4 w-28" />
          </div>
        ))}
      </div>
    </div>
  )
}

export { EsqueletoExposiciones }
