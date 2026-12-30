import Link from "next/link"
import {
  ArrowLeftIcon,
  Building2,
  CalendarDays,
  Frame,
  Handshake,
  MapPin,
  Palette,
} from "lucide-react"
import {
  ETIQUETAS_ESTADO_CONVENIO,
  ETIQUETAS_ESTADO_ITEM_PRESTAMO,
  ETIQUETAS_PROPIEDAD_OBRA,
  ETIQUETAS_TIPO_EXPOSICION_OBRA,
  ETIQUETAS_TIPO_OBRA,
  type ObraDetalleDTO,
  type UbicacionDTO,
} from "@/modules/inventario"
import type { MuseoExternoDTO } from "@/modules/convenios"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { formatearFecha, formatearPrecio } from "@/lib/portal/formato"
import { EditarObra } from "./editar-obra"
import { EliminarObra } from "./eliminar-obra"
import type {
  ResultadoActualizarObraUI,
  ResultadoEliminarObraUI,
} from "./tipos"

export type EdicionObra = {
  ubicaciones: UbicacionDTO[]
  museosExternos: MuseoExternoDTO[]
  accionActualizar: (datos: unknown) => Promise<ResultadoActualizarObraUI>
}

export type EliminacionObra = {
  accionEliminar: (id: unknown) => Promise<ResultadoEliminarObraUI>
}

function Dato({
  etiqueta,
  children,
}: {
  etiqueta: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
      <dd className="text-sm font-medium text-foreground">{children}</dd>
    </div>
  )
}

function DetalleObra({
  obra,
  edicion,
  eliminacion,
}: {
  obra: ObraDetalleDTO
  edicion?: EdicionObra
  eliminacion?: EliminacionObra
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/admin/obras"
            className={buttonVariants({
              variant: "ghost",
              size: "sm",
              className: "-ml-2 w-fit",
            })}
          >
            <ArrowLeftIcon aria-hidden="true" data-icon="inline-start" />
            Volver a obras
          </Link>
          {(edicion || eliminacion) && (
            <div className="flex flex-wrap items-center gap-2">
              {edicion && (
                <EditarObra
                  obra={obra}
                  ubicaciones={edicion.ubicaciones}
                  museosExternos={edicion.museosExternos}
                  accionActualizar={edicion.accionActualizar}
                />
              )}
              {eliminacion && (
                <EliminarObra
                  obra={obra}
                  accionEliminar={eliminacion.accionEliminar}
                />
              )}
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">
              {ETIQUETAS_TIPO_OBRA[obra.type]}
            </Badge>
            <Badge variant={obra.isOwned ? "secondary" : "default"}>
              {obra.isOwned
                ? ETIQUETAS_PROPIEDAD_OBRA.owned
                : ETIQUETAS_PROPIEDAD_OBRA.borrowed}
            </Badge>
          </div>
          <h1
            id="obra-title"
            className="font-heading text-3xl font-semibold text-balance"
          >
            {obra.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            {obra.author} · {obra.artisticMovement} · {obra.creationYear}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette aria-hidden="true" className="size-4 text-primary" />
            Datos artísticos
          </CardTitle>
          <CardDescription>
            Información registrada de la obra en el inventario del museo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Dato etiqueta="Autor">{obra.author}</Dato>
            <Dato etiqueta="Tipo">{ETIQUETAS_TIPO_OBRA[obra.type]}</Dato>
            <Dato etiqueta="Corriente artística">
              {obra.artisticMovement}
            </Dato>
            <Dato etiqueta="Año de creación">{obra.creationYear}</Dato>
            <Dato etiqueta="Estado de conservación">
              {obra.conservationStatus}
            </Dato>
            <Dato etiqueta="Valor asegurado">
              {formatearPrecio(obra.insuredValue)}
            </Dato>
            {obra.displayDate && (
              <Dato etiqueta="Fecha de exhibición">
                {formatearFecha(obra.displayDate)}
              </Dato>
            )}
          </dl>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin aria-hidden="true" className="size-4 text-primary" />
              Ubicación y propiedad
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="flex flex-col gap-4">
              <Dato etiqueta="Ubicación actual">{obra.location.name}</Dato>
              <Dato etiqueta="Condición">
                {obra.isOwned
                  ? ETIQUETAS_PROPIEDAD_OBRA.owned
                  : ETIQUETAS_PROPIEDAD_OBRA.borrowed}
              </Dato>
              {!obra.isOwned && obra.ownerMuseum && (
                <Dato etiqueta="Museo propietario">
                  <span className="flex items-center gap-2">
                    <Building2
                      aria-hidden="true"
                      className="size-4 text-muted-foreground"
                    />
                    {obra.ownerMuseum.name}
                  </span>
                </Dato>
              )}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays aria-hidden="true" className="size-4 text-primary" />
              Exposiciones asociadas
            </CardTitle>
            <CardDescription>
              Exposiciones del museo que incluyen esta obra.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {obra.exposiciones.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Esta obra no está asociada a ninguna exposición.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {obra.exposiciones.map((exposicion) => (
                  <li
                    key={exposicion.id}
                    className="flex flex-col gap-1 rounded-lg border p-3"
                  >
                    <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {exposicion.title}
                      <Badge variant="outline">
                        {ETIQUETAS_TIPO_EXPOSICION_OBRA[exposicion.type]}
                      </Badge>
                    </span>
                    {exposicion.startDate && exposicion.endDate ? (
                      <span className="text-xs text-muted-foreground">
                        {formatearFecha(exposicion.startDate)} –{" "}
                        {formatearFecha(exposicion.endDate)}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Sin fechas definidas
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {obra.prestamos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Handshake aria-hidden="true" className="size-4 text-primary" />
              Préstamo
            </CardTitle>
            <CardDescription>
              Convenios de préstamo y estado de la obra en cada convenio.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {obra.prestamos.map((prestamo, indice) => (
              <div key={prestamo.agreementId} className="flex flex-col gap-3">
                {indice > 0 && <Separator />}
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-medium">
                    {`Convenio #${prestamo.agreementId}`}
                  </h3>
                  <Badge variant="outline">
                    {ETIQUETAS_ESTADO_CONVENIO[prestamo.agreementStatus]}
                  </Badge>
                  <Badge variant="secondary">
                    {`Ítem: ${ETIQUETAS_ESTADO_ITEM_PRESTAMO[prestamo.itemStatus]}`}
                  </Badge>
                </div>
                <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Dato etiqueta="Museo externo">
                    {prestamo.externalMuseum.name}
                  </Dato>
                  <Dato etiqueta="Exposición">
                    {prestamo.exhibition.title}
                  </Dato>
                  <Dato etiqueta="Vigencia">
                    {formatearFecha(prestamo.startDate)} –{" "}
                    {formatearFecha(prestamo.endDate)}
                  </Dato>
                  {prestamo.signedAt && (
                    <Dato etiqueta="Firmado">
                      {formatearFecha(prestamo.signedAt)}
                    </Dato>
                  )}
                </dl>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Frame aria-hidden="true" className="size-3.5" />
        {edicion
          ? "El encargado de inventario puede actualizar o eliminar esta obra."
          : "Consulta de solo lectura del inventario del museo."}
      </p>
    </div>
  )
}

export { DetalleObra }
