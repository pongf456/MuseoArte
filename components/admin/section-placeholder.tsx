import { Construction } from "lucide-react"
import { Badge } from "@/components/ui/badge"

function SectionPlaceholder({ title }: { title: string }) {
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <h1 className="font-heading text-3xl font-semibold">{title}</h1>
      <div>
        <Badge variant="secondary">
          <Construction aria-hidden="true" data-icon="inline-start" />
          Sección en construcción
        </Badge>
      </div>
      <p className="text-muted-foreground">
        Esta sección estará disponible en una próxima entrega.
      </p>
    </div>
  )
}

export { SectionPlaceholder }
