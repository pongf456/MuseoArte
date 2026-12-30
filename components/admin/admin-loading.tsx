import { Skeleton } from "@/components/ui/skeleton"

function AdminLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-background" aria-busy="true">
      <div className="flex h-14 items-center gap-3 border-b px-4">
        <Skeleton className="h-6 w-28" />
        <Skeleton className="ml-auto h-5 w-24" />
      </div>
      <div className="flex flex-1">
        <div className="hidden w-64 flex-col gap-2 border-r p-3 md:flex">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-full" />
          ))}
        </div>
        <div className="flex flex-1 flex-col gap-4 px-4 py-6 md:px-8">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-32 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export { AdminLoading }
