import { Skeleton } from "@/components/ui/skeleton"

function EsqueletoCatalogoExposiciones() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-6">
      <span className="sr-only">Cargando catálogo de exposiciones…</span>
      <div
        className="grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,15rem)_auto] sm:items-end sm:p-5"
        aria-hidden="true"
      >
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-full" />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-8 w-full" />
        </div>
        <Skeleton className="h-8 w-full sm:w-24" />
      </div>
      <div
        className="grid gap-5 md:grid-cols-2 lg:grid-cols-3"
        aria-hidden="true"
      >
        {Array.from({ length: 6 }).map((_, index) => (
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

export { EsqueletoCatalogoExposiciones }
