"use client"

import { useId, useState, type FormEvent } from "react"
import { SearchIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type SearchBarProps = {
  label?: string
  placeholder?: string
  buttonLabel?: string
  defaultValue?: string
  onSearch?: (query: string) => void
  className?: string
}

/** Barra de búsqueda con etiqueta accesible, icono y acción de envío. */
function SearchBar({
  label = "Buscar",
  placeholder = "Escribe un término de búsqueda",
  buttonLabel = "Buscar",
  defaultValue = "",
  onSearch,
  className,
}: SearchBarProps) {
  const inputId = useId()
  const [query, setQuery] = useState(defaultValue)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSearch?.(query.trim())
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={className}>
      <Label htmlFor={inputId} className="sr-only">
        {label}
      </Label>
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={placeholder}
            className="pl-8"
          />
        </div>
        <Button type="submit">
          <SearchIcon data-icon="inline-start" aria-hidden="true" />
          {buttonLabel}
        </Button>
      </div>
    </form>
  )
}

export { SearchBar }
