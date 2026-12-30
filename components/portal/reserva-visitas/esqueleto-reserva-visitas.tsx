import { Skeleton } from "@/components/ui/skeleton";

function EsqueletoReservaVisitas() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,21rem)]"
    >
      <span className="sr-only">Cargando formulario de reserva…</span>
      <div className="flex flex-col gap-6" aria-hidden="true">
        <div className="grid gap-2 sm:grid-cols-5">
          {Array.from({ length: 5 }).map((_, indice) => (
            <Skeleton key={indice} className="h-10 w-full" />
          ))}
        </div>
        <div className="flex flex-col gap-3 rounded-xl border bg-card p-5">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-9 w-48 self-end" />
        </div>
      </div>
      <div
        className="flex flex-col gap-3 rounded-xl border bg-card p-5"
        aria-hidden="true"
      >
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-9 w-full" />
      </div>
    </div>
  );
}

export { EsqueletoReservaVisitas };
