"use client"

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type PaginationProps = {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  className?: string
}

/** Paginación con resumen accesible y botones anterior/siguiente. */
function Pagination({ page, totalPages, onPageChange, className }: PaginationProps) {
  const total = Math.max(1, totalPages)
  const canGoPrevious = page > 1
  const canGoNext = page < total

  return (
    <nav
      aria-label="Paginación"
      className={cn("flex items-center justify-between gap-4", className)}
    >
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Página {page} de {total}
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canGoPrevious}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeftIcon data-icon="inline-start" aria-hidden="true" />
          Anterior
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canGoNext}
          onClick={() => onPageChange(page + 1)}
        >
          Siguiente
          <ChevronRightIcon data-icon="inline-end" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  )
}

export { Pagination }
