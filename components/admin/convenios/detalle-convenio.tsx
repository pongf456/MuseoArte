"use client"

import Link from "next/link"
import { useState } from "react"
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Frame,
  Handshake,
  Palette,
} from "lucide-react"
import type {
  EstadoConvenio,
  EstadoItemPrestamo,
  RespuestaSolicitudPrestamo,
} from "@/modules/convenios/domain"
import type { ConvenioDetalleDTO } from "@/modules/convenios/application"
import { formatearFecha, formatearFechaHora } from "@/lib/portal/formato"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  InsigniaEstadoConvenio,
  InsigniaEstadoItemPrestamo,
} from "./insignia-estado"
import { AccionFormalizacion } from "./formalizacion-convenio"
import { AccionRespuestaSolicitud } from "./respuesta-solicitud"
import { AccionItemPrestamo } from "./accion-item-prestamo"
import { AccionCierreConvenio } from "./cierre-convenio"
import type {
  ActualizacionItemPrestamo,
  ResultadoCierrePrestamoUI,
  ResultadoFormalizacionPrestamoUI,
  ResultadoGestionItemPrestamoUI,
  ResultadoRespuestaPrestamoUI,
} from "./tipos"

const MENSAJES_ESTADO: Record<EstadoConvenio, string> = {
  requested:
    "El convenio está en estado «Solicitado». Registra la respuesta del museo externo antes de continuar con el flujo.",
  approved:
    "El convenio ya fue aprobado por el museo externo. Formaliza el convenio registrando la fecha de firma para continuar con el flujo.",
  rejected:
    "El convenio fue rechazado por el museo externo y no admite más acciones.",
  formalized:
    "El convenio está formalizado. Registra la recepción, la verificación y la devolución de cada obra desde la tabla de ítems.",
  closed: "El convenio está cerrado y no admite más acciones.",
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

type DetalleConvenioProps = {
  convenio: ConvenioDetalleDTO
  accionResponder: (datos: unknown) => Promise<ResultadoRespuestaPrestamoUI>
  accionFormalizar: (datos: unknown) => Promise<ResultadoFormalizacionPrestamoUI>
  accionGestionarItem: (
    datos: unknown,
  ) => Promise<ResultadoGestionItemPrestamoUI>
  accionCerrar: (datos: unknown) => Promise<ResultadoCierrePrestamoUI>
}

function DetalleConvenio({
  convenio,
  accionResponder,
  accionFormalizar,
  accionGestionarItem,
  accionCerrar,
}: DetalleConvenioProps) {
  const [estadoConvenio, setEstadoConvenio] = useState<EstadoConvenio>(
    convenio.status,
  )
  const [signedAt, setSignedAt] = useState(convenio.signedAt)
  const [items, setItems] = useState(convenio.items)

  const manejarRespuesta = (resultado: {
    estado: RespuestaSolicitudPrestamo
    estadoItems: EstadoItemPrestamo
  }) => {
    setEstadoConvenio(resultado.estado)
    setItems((actuales) =>
      actuales.map((item) => ({
        ...item,
        status: resultado.estadoItems,
      })),
    )
  }

  const manejarFormalizacion = (resultado: {
    estado: EstadoConvenio
    signedAt: string
  }) => {
    setEstadoConvenio(resultado.estado)
    setSignedAt(resultado.signedAt)
  }

  const manejarCierre = (resultado: { estado: EstadoConvenio }) => {
    setEstadoConvenio(resultado.estado)
  }

  const manejarItemActualizado = (resultado: ActualizacionItemPrestamo) => {
    setItems((actuales) =>
      actuales.map((item) =>
        item.artworkId === resultado.artworkId
          ? {
              ...item,
              status: resultado.estado,
              receivedAt: resultado.receivedAt,
              returnedAt: resultado.returnedAt,
            }
          : item,
      ),
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link
          href="/admin/convenios"
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "-ml-2 w-fit",
          })}
        >
          <ArrowLeft aria-hidden="true" data-icon="inline-start" />
          Volver a convenios
        </Link>

        <Card>
          <CardHeader>
            <div>
              <InsigniaEstadoConvenio estado={estadoConvenio} />
            </div>
            <h1 className="font-heading text-3xl font-semibold text-balance">
              {`Convenio de préstamo #${convenio.id}`}
            </h1>
            <CardDescription>
              Resumen del convenio con el museo externo y las obras
              solicitadas para la exposición temporal.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Dato etiqueta="Museo externo">
                <span className="flex items-center gap-2">
                  <Building2
                    aria-hidden="true"
                    className="size-4 text-muted-foreground"
                  />
                  {convenio.externalMuseum.name}
                </span>
              </Dato>
              <Dato etiqueta="Exposición">
                <span className="flex items-center gap-2">
                  <Palette
                    aria-hidden="true"
                    className="size-4 text-muted-foreground"
                  />
                  {convenio.exhibition.title}
                </span>
              </Dato>
              <Dato etiqueta="Fechas del préstamo">
                <span className="flex items-center gap-2">
                  <CalendarDays
                    aria-hidden="true"
                    className="size-4 text-muted-foreground"
                  />
                  {`${formatearFecha(convenio.startDate)} – ${formatearFecha(convenio.endDate)}`}
                </span>
              </Dato>
              {signedAt && (
                <Dato etiqueta="Fecha de firma">
                  {formatearFecha(signedAt)}
                </Dato>
              )}
            </dl>
          </CardContent>
        </Card>

        <section
          aria-labelledby="acciones-convenio-title"
          className="flex flex-col gap-4"
        >
          <Card>
            <CardHeader>
              <h2
                id="acciones-convenio-title"
                className="font-heading text-2xl font-semibold"
              >
                Acciones del convenio
              </h2>
              <CardDescription>
                {MENSAJES_ESTADO[estadoConvenio]}
              </CardDescription>
            </CardHeader>
            {estadoConvenio === "requested" && (
              <CardContent className="flex flex-col items-start gap-2">
                <AccionRespuestaSolicitud
                  convenioId={convenio.id}
                  cantidadObras={items.length}
                  accionResponder={accionResponder}
                  onRespondido={manejarRespuesta}
                />
                <p className="text-sm text-muted-foreground">
                  La respuesta se registra para el convenio completo y no puede
                  modificarse después.
                </p>
              </CardContent>
            )}
            {estadoConvenio === "approved" && (
              <CardContent className="flex flex-col items-start gap-2">
                <AccionFormalizacion
                  convenioId={convenio.id}
                  accionFormalizar={accionFormalizar}
                  onFormalizado={manejarFormalizacion}
                />
                <p className="text-sm text-muted-foreground">
                  Al formalizar se registra la fecha de firma del convenio y se
                  habilitan las acciones de recepción y devolución de obras.
                </p>
              </CardContent>
            )}
            {estadoConvenio === "formalized" && (
              <CardContent className="flex flex-col items-start gap-3">
                <p
                  role="status"
                  className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm text-foreground"
                >
                  {signedAt
                    ? `Fecha de formalización: ${formatearFecha(signedAt)}. Registra la recepción, la verificación y la devolución de cada obra en la tabla de ítems.`
                    : "Registra la recepción, la verificación y la devolución de cada obra en la tabla de ítems."}
                </p>
                <AccionCierreConvenio
                  convenioId={convenio.id}
                  items={items}
                  accionCerrar={accionCerrar}
                  onCerrado={manejarCierre}
                />
                <p className="text-sm text-muted-foreground">
                  El convenio solo puede cerrarse cuando todas sus obras estén
                  devueltas; al cerrarlo queda de solo consulta.
                </p>
              </CardContent>
            )}
          </Card>
        </section>
      </div>

      <section
        aria-labelledby="items-prestamo-title"
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-1">
          <h2
            id="items-prestamo-title"
            className="font-heading text-2xl font-semibold"
          >
            Obras solicitadas
          </h2>
          <p aria-live="polite" className="text-sm text-muted-foreground">
            {items.length === 0
              ? "Sin obras solicitadas"
              : `${items.length} ${
                  items.length === 1
                    ? "obra solicitada"
                    : "obras solicitadas"
                }`}
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Handshake aria-hidden="true" className="size-4 text-primary" />
              Detalle de ítems
            </CardTitle>
            <CardDescription>
              Estado y fechas de recepción y devolución de cada obra del
              convenio.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            {items.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Frame aria-hidden="true" />
                  </EmptyMedia>
                  <EmptyTitle>Este convenio no tiene obras solicitadas</EmptyTitle>
                  <EmptyDescription>
                    Las obras solicitadas aparecerán aquí con su estado.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <Table>
                <TableCaption className="sr-only">
                  Obras solicitadas en el convenio de préstamo #{convenio.id}
                </TableCaption>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col" className="px-4">
                      Obra
                    </TableHead>
                    <TableHead scope="col" className="px-4">
                      Autor
                    </TableHead>
                    <TableHead scope="col" className="px-4">
                      Estado
                    </TableHead>
                    <TableHead scope="col" className="px-4">
                      Recepción
                    </TableHead>
                    <TableHead scope="col" className="px-4">
                      Devolución
                    </TableHead>
                    {estadoConvenio === "formalized" && (
                      <TableHead scope="col" className="px-4 text-right">
                        Acciones
                      </TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.artworkId}>
                      <TableCell className="px-4 font-medium whitespace-normal">
                        {item.artworkName}
                      </TableCell>
                      <TableCell className="px-4 text-muted-foreground whitespace-normal">
                        {item.artworkAuthor}
                      </TableCell>
                      <TableCell className="px-4">
                        <InsigniaEstadoItemPrestamo estado={item.status} />
                      </TableCell>
                      <TableCell className="px-4 whitespace-normal">
                        {item.receivedAt
                          ? formatearFechaHora(item.receivedAt)
                          : "—"}
                      </TableCell>
                      <TableCell className="px-4 whitespace-normal">
                        {item.returnedAt
                          ? formatearFechaHora(item.returnedAt)
                          : "—"}
                      </TableCell>
                      {estadoConvenio === "formalized" && (
                        <TableCell className="px-4 text-right">
                          <AccionItemPrestamo
                            convenioId={convenio.id}
                            item={item}
                            accionGestionarItem={accionGestionarItem}
                            onActualizado={manejarItemActualizado}
                          />
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </section>

      <p className="text-xs text-muted-foreground">
        Las acciones disponibles dependen del estado actual del convenio y se
        habilitan a medida que avanza el flujo de préstamo.
      </p>
    </div>
  )
}

export { DetalleConvenio }
