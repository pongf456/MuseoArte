"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  CreditCard,
  Info,
} from "lucide-react";
import { DatePicker } from "@/components/date-picker";
import { FormField } from "@/components/form-field";
import { ResumenCompra } from "@/components/resumen-compra";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { ETIQUETAS_TIPO_EXPOSICION } from "@/lib/portal/etiquetas";
import {
  formatearFecha,
  formatearPrecio,
  formatearRangoFechas,
} from "@/lib/portal/formato";
import {
  ETIQUETAS_DIA,
  etiquetaIdioma,
  formatearHora,
  type DiaSemana,
} from "@/modules/guias/domain";
import {
  CANTIDAD_MAXIMA_ENTRADAS,
  LONGITUD_MAXIMA_NOMBRE,
  calcularPrecioEntrada,
  esFechaISOValida,
  redondearImporte,
  type ExposicionVenta,
  type TipoEntrada,
} from "@/modules/ventas/domain";
import { ComprobanteReservaVisita } from "./comprobante-reserva-visita";
import {
  crearEsquemaExposicionFecha,
  crearEsquemaVisitantes,
  esquemaPagoTaquilla,
  type DatosExposicionFecha,
  type DatosPagoTaquilla,
  type DatosVisitantes,
  type VisitanteFormulario,
} from "./esquemas";
import {
  crearEsquemaIdiomaTourVisita,
  crearEsquemaTipoCantidadVisita,
  type DatosIdiomaTourVisita,
  type DatosTipoCantidadVisita,
} from "./esquemas-visita-guiada";
import type {
  AccionConsultarToursTaquilla,
  AccionReservarVisitaTaquilla,
  BoletoReservaTaquillaUI,
  IdiomaVisitaUI,
  OpcionesVisitaGuiadaTaquillaUI,
  TourConfirmacionTaquillaUI,
  TourDisponibleTaquillaUI,
} from "./tipos-visita-guiada";

type Paso = 1 | 2 | 3 | 4 | 5 | 6;

type Confirmacion = {
  boletos: BoletoReservaTaquillaUI[];
  total: number;
  idTransaccion: string;
  tour: TourConfirmacionTaquillaUI;
  exposicionTitulo: string;
  exhibitionId: number;
  fechaVisita: string;
};

type GestionReservaVisitaProps = OpcionesVisitaGuiadaTaquillaUI & {
  accionConsultarTours: AccionConsultarToursTaquilla;
  accionReservar: AccionReservarVisitaTaquilla;
};

const PASOS: { numero: Paso; etiqueta: string }[] = [
  { numero: 1, etiqueta: "Exposición y fecha" },
  { numero: 2, etiqueta: "Idioma y tour" },
  { numero: 3, etiqueta: "Tipo y cantidad" },
  { numero: 4, etiqueta: "Visitantes" },
  { numero: 5, etiqueta: "Resumen y pago" },
  { numero: 6, etiqueta: "Comprobante" },
];

const ESTILO_SELECT =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30";

const visitanteVacio = (): VisitanteFormulario => ({ names: "", surnames: "" });

function diaLegible(day: number): string {
  return ETIQUETAS_DIA[day as DiaSemana] ?? "Día no disponible";
}

function GestionReservaVisita({
  exposiciones,
  tiposEntrada,
  idiomas,
  accionConsultarTours,
  accionReservar,
}: GestionReservaVisitaProps) {
  const [paso, setPaso] = useState<Paso>(1);
  const [exhibitionId, setExhibitionId] = useState<number | null>(null);
  const [visitDate, setVisitDate] = useState("");
  const [languageId, setLanguageId] = useState<number | null>(null);
  const [tours, setTours] = useState<TourDisponibleTaquillaUI[] | null>(null);
  const [cargandoTours, setCargandoTours] = useState(false);
  const [errorTours, setErrorTours] = useState<string | null>(null);
  const [tourId, setTourId] = useState<number | null>(null);
  const [ticketTypeId, setTicketTypeId] = useState<number | null>(null);
  const [cantidad, setCantidad] = useState(1);
  const [visitantes, setVisitantes] = useState<VisitanteFormulario[]>([]);
  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null);
  const [errorPago, setErrorPago] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);
  const enviandoRef = useRef(false);
  const solicitudToursRef = useRef(0);
  const consultaKeyRef = useRef<string | null>(null);

  const exposicionSeleccionada =
    exposiciones.find((exposicion) => exposicion.id === exhibitionId) ?? null;
  const idiomaSeleccionado =
    idiomas.find((idioma) => idioma.id === languageId) ?? null;
  const tourSeleccionado =
    tours?.find((tour) => tour.id === tourId) ?? null;
  const tipoSeleccionado =
    tiposEntrada.find((tipo) => tipo.id === ticketTypeId) ?? null;

  useEffect(() => {
    if (paso > 1) {
      document
        .getElementById(
          paso === 6 ? "titulo-paso-taquilla-visita" : "titulo-paso-taquilla",
        )
        ?.focus();
    }
  }, [paso]);

  async function cargarTours(fecha: string, idioma: number, forzar = false) {
    if (!esFechaISOValida(fecha) || !Number.isInteger(idioma)) return;
    const key = `${fecha}|${idioma}`;
    if (!forzar && consultaKeyRef.current === key && tours !== null) return;

    consultaKeyRef.current = key;
    const solicitud = ++solicitudToursRef.current;
    setCargandoTours(true);
    setErrorTours(null);
    setTours(null);

    try {
      const respuesta = await accionConsultarTours({
        visitDate: fecha,
        languageId: idioma,
      });
      if (solicitud !== solicitudToursRef.current) return;
      if (respuesta.estado === "ok") {
        setTours(respuesta.tours);
      } else {
        setTours([]);
        setErrorTours(respuesta.motivo);
      }
    } catch {
      if (solicitud !== solicitudToursRef.current) return;
      setTours([]);
      setErrorTours(
        "No pudimos consultar los tours disponibles. Inténtalo de nuevo.",
      );
    } finally {
      if (solicitud === solicitudToursRef.current) setCargandoTours(false);
    }
  }

  function guardarExposicionFecha(datos: DatosExposicionFecha) {
    const nuevaFecha = datos.visitDate;
    if (nuevaFecha !== visitDate) {
      solicitudToursRef.current += 1;
      consultaKeyRef.current = null;
      setLanguageId(null);
      setTourId(null);
      setTours(null);
      setErrorTours(null);
      setCargandoTours(false);
    }
    setExhibitionId(Number(datos.exhibitionId));
    setVisitDate(nuevaFecha);
    setPaso(2);
  }

  function cambiarIdioma(valor: string) {
    const idioma = valor ? Number(valor) : null;
    setLanguageId(idioma);
    setTourId(null);
    setTours(null);
    consultaKeyRef.current = null;
    setErrorTours(null);
    if (idioma !== null) void cargarTours(visitDate, idioma);
  }

  function reintentarTours() {
    if (languageId === null) return;
    setErrorTours(null);
    setTours(null);
    consultaKeyRef.current = null;
    void cargarTours(visitDate, languageId, true);
  }

  function guardarIdiomaTour(datos: DatosIdiomaTourVisita) {
    setLanguageId(Number(datos.languageId));
    setTourId(Number(datos.tourId));
    setPaso(3);
  }

  function guardarTipoCantidad(datos: DatosTipoCantidadVisita) {
    const nuevaCantidad = Number(datos.cantidad);
    setTicketTypeId(Number(datos.ticketTypeId));
    setCantidad(nuevaCantidad);
    setVisitantes((previos) =>
      Array.from(
        { length: nuevaCantidad },
        (_, indice) => previos[indice] ?? visitanteVacio(),
      ),
    );
    setPaso(4);
  }

  function guardarVisitantes(datos: DatosVisitantes) {
    setVisitantes(datos.visitantes);
    setPaso(5);
  }

  async function pagar(resultadoPagoForzado: "aprobado" | "rechazado") {
    if (
      !exposicionSeleccionada ||
      !tipoSeleccionado ||
      !tourSeleccionado ||
      !idiomaSeleccionado
    ) {
      return;
    }
    if (enviandoRef.current) return;

    enviandoRef.current = true;
    setProcesando(true);
    setErrorPago(null);

    let respuesta;
    try {
      respuesta = await accionReservar({
        exhibitionId: exposicionSeleccionada.id,
        ticketTypeId: tipoSeleccionado.id,
        tourId: tourSeleccionado.id,
        languageId: idiomaSeleccionado.id,
        visitDate,
        visitantes: visitantes.map((visitante) => ({
          names: visitante.names.trim(),
          surnames: visitante.surnames.trim(),
        })),
        resultadoPagoForzado,
      });
    } catch {
      respuesta = {
        estado: "error" as const,
        motivo:
          "No pudimos procesar la reserva. Los datos se conservan; inténtalo de nuevo.",
      };
    } finally {
      enviandoRef.current = false;
      setProcesando(false);
    }

    if (respuesta.estado === "confirmada") {
      setConfirmacion({
        boletos: respuesta.boletos,
        total: respuesta.total,
        idTransaccion: respuesta.idTransaccion,
        tour: respuesta.tour,
        exposicionTitulo: exposicionSeleccionada.title,
        exhibitionId: exposicionSeleccionada.id,
        fechaVisita: visitDate,
      });
      setErrorPago(null);
      setPaso(6);
      toast.success(
        `Se emitieron ${respuesta.boletos.length} ${
          respuesta.boletos.length === 1 ? "boleto" : "boletos"
        } para la visita guiada.`,
      );
      return;
    }

    setErrorPago(respuesta.motivo);
    toast.error(respuesta.motivo);
  }

  function reiniciarReserva() {
    solicitudToursRef.current += 1;
    setPaso(1);
    setExhibitionId(null);
    setVisitDate("");
    setLanguageId(null);
    setTours(null);
    consultaKeyRef.current = null;
    setCargandoTours(false);
    setErrorTours(null);
    setTourId(null);
    setTicketTypeId(null);
    setCantidad(1);
    setVisitantes([]);
    setConfirmacion(null);
    setErrorPago(null);
    setProcesando(false);
    enviandoRef.current = false;
  }

  const pasoActual = PASOS.find((item) => item.numero === paso)!;
  const cupoRestante = tourSeleccionado?.cupoRestante ?? CANTIDAD_MAXIMA_ENTRADAS;

  return (
    <div
      className={`grid gap-8 lg:items-start ${
        paso < 6 ? "lg:grid-cols-[minmax(0,1fr)_minmax(17rem,21rem)]" : ""
      }`}
    >
      <div className="flex flex-col gap-6">
        <nav
          aria-label="Pasos de la reserva de visita guiada en taquilla"
          className="print:hidden"
        >
          <ol className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {PASOS.map((item) => {
              const actual = paso === item.numero;
              const completado = paso > item.numero;
              return (
                <li
                  key={item.numero}
                  aria-current={actual ? "step" : undefined}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                    actual
                      ? "border-primary bg-primary/5 font-medium text-foreground"
                      : completado
                        ? "border-border bg-card text-muted-foreground"
                        : "border-border/60 bg-muted/40 text-muted-foreground"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      actual
                        ? "bg-primary text-primary-foreground"
                        : completado
                          ? "bg-success/15 text-success"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {completado ? <Check className="size-3.5" /> : item.numero}
                  </span>
                  <span>{item.etiqueta}</span>
                </li>
              );
            })}
          </ol>
        </nav>

        {paso < 6 ? (
          <section
            aria-labelledby="titulo-paso-taquilla"
            className="flex flex-col gap-5"
          >
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-primary">
                Paso {paso} de {PASOS.length}
              </p>
              <h2
                id="titulo-paso-taquilla"
                tabIndex={-1}
                className="font-heading text-3xl font-semibold outline-none"
              >
                {paso === 1
                  ? "Exposición y fecha"
                  : paso === 2
                    ? "Idioma y tour"
                    : paso === 3
                      ? "Tipo de entrada y cantidad"
                      : paso === 4
                        ? "Datos de los visitantes"
                        : "Resumen y pago simulado"}
              </h2>
            </div>

            {paso === 1 ? (
              <PasoExposicionFecha
                exposiciones={exposiciones}
                valoresIniciales={{
                  exhibitionId:
                    exhibitionId !== null ? String(exhibitionId) : "",
                  visitDate,
                }}
                onSiguiente={guardarExposicionFecha}
              />
            ) : null}

            {paso === 2 ? (
              <PasoIdiomaTour
                idiomas={idiomas}
                tours={tours}
                cargandoTours={cargandoTours}
                errorTours={errorTours}
                visitDate={visitDate}
                idiomaSeleccionado={idiomaSeleccionado}
                valoresIniciales={{
                  languageId:
                    languageId !== null ? String(languageId) : "",
                  tourId: tourId !== null ? String(tourId) : "",
                }}
                onCambiarIdioma={cambiarIdioma}
                onReintentar={reintentarTours}
                onCambiarFecha={() => setPaso(1)}
                onVolver={() => setPaso(1)}
                onSiguiente={guardarIdiomaTour}
              />
            ) : null}

            {paso === 3 && tourSeleccionado ? (
              <PasoTipoCantidadVisita
                tiposEntrada={tiposEntrada}
                tour={tourSeleccionado}
                cupoRestante={cupoRestante}
                valoresIniciales={{
                  ticketTypeId:
                    ticketTypeId !== null ? String(ticketTypeId) : "",
                  cantidad: String(cantidad),
                }}
                onVolver={() => setPaso(2)}
                onSiguiente={guardarTipoCantidad}
              />
            ) : null}

            {paso === 4 ? (
              <PasoVisitantes
                cantidad={cantidad}
                visitantesIniciales={visitantes}
                onVolver={() => setPaso(3)}
                onSiguiente={guardarVisitantes}
              />
            ) : null}

            {paso === 5 &&
            exposicionSeleccionada &&
            tipoSeleccionado &&
            tourSeleccionado &&
            idiomaSeleccionado ? (
              <PasoResumenPagoVisita
                exposicion={exposicionSeleccionada}
                tipoEntrada={tipoSeleccionado}
                tour={tourSeleccionado}
                idioma={idiomaSeleccionado}
                fechaVisita={visitDate}
                visitantes={visitantes}
                procesando={procesando}
                errorPago={errorPago}
                onVolver={() => {
                  setErrorPago(null);
                  setPaso(4);
                }}
                onPagar={pagar}
              />
            ) : null}
          </section>
        ) : null}

        {paso === 6 && confirmacion ? (
          <section
            aria-label="Confirmación de reserva de visita guiada"
            className="flex flex-col gap-5"
          >
            <ComprobanteReservaVisita
              boletos={confirmacion.boletos}
              total={confirmacion.total}
              idTransaccion={confirmacion.idTransaccion}
              tour={confirmacion.tour}
              tituloExposicion={confirmacion.exposicionTitulo}
              exhibitionId={confirmacion.exhibitionId}
              fechaVisita={confirmacion.fechaVisita}
              onNuevaReserva={reiniciarReserva}
            />
          </section>
        ) : null}
      </div>

      {paso < 6 ? (
        <ResumenCompra
          exposicion={exposicionSeleccionada}
          tipoEntrada={tipoSeleccionado}
          fechaVisita={visitDate}
          cantidad={cantidad}
          titulo="Resumen de precios"
          detalles={[
            {
              etiqueta: "Idioma",
              valor: idiomaSeleccionado
                ? etiquetaIdioma(idiomaSeleccionado.tag)
                : "Sin seleccionar",
            },
            {
              etiqueta: "Guía",
              valor: tourSeleccionado
                ? `${tourSeleccionado.guia.names} ${tourSeleccionado.guia.surnames}`
                : "Sin seleccionar",
            },
            {
              etiqueta: "Horario",
              valor: tourSeleccionado
                ? `${diaLegible(tourSeleccionado.horario.day)} · ${formatearHora(tourSeleccionado.horario.startTime)} – ${formatearHora(tourSeleccionado.horario.endTime)}`
                : "Sin seleccionar",
            },
            ...(tourSeleccionado
              ? [
                  {
                    etiqueta: "Cupo restante",
                    valor:
                      tourSeleccionado.cupoRestante === 1
                        ? "1 cupo"
                        : `${tourSeleccionado.cupoRestante} cupos`,
                  },
                ]
              : []),
          ]}
        />
      ) : null}

      <span className="sr-only" aria-live="polite">
        Paso {paso} de {PASOS.length}: {pasoActual.etiqueta}
      </span>
    </div>
  );
}

type PasoExposicionFechaProps = {
  exposiciones: ExposicionVenta[];
  valoresIniciales: DatosExposicionFecha;
  onSiguiente: (datos: DatosExposicionFecha) => void;
};

function PasoExposicionFecha({
  exposiciones,
  valoresIniciales,
  onSiguiente,
}: PasoExposicionFechaProps) {
  const esquema = useMemo(
    () => crearEsquemaExposicionFecha(exposiciones),
    [exposiciones],
  );
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<DatosExposicionFecha>({
    resolver: zodResolver(esquema),
    defaultValues: valoresIniciales,
  });
  const exhibitionId = useWatch({ control, name: "exhibitionId" });

  const seleccionada = exposiciones.find(
    (exposicion) => String(exposicion.id) === exhibitionId,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Datos de la visita guiada</CardTitle>
        <CardDescription>
          Elige la exposición y la fecha en que se realizará la visita guiada.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {exposiciones.length === 0 ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            No hay exposiciones disponibles para reserva en este momento.
          </p>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit(onSiguiente)}
            className="flex flex-col gap-5"
          >
            <FormField
              id="taquilla-visita-exposicion"
              label="Exposición"
              error={errors.exhibitionId?.message}
              required
              description={
                seleccionada
                  ? `${ETIQUETAS_TIPO_EXPOSICION[seleccionada.type]}${
                      formatearRangoFechas(seleccionada)
                        ? ` · ${formatearRangoFechas(seleccionada)}`
                        : ""
                    } · ${formatearPrecio(seleccionada.ticketPrice)}`
                  : "Selecciona la exposición de la visita guiada."
              }
            >
              {(control) => (
                <select
                  {...control}
                  {...register("exhibitionId")}
                  className={ESTILO_SELECT}
                >
                  <option value="">Selecciona una exposición</option>
                  {exposiciones.map((exposicion) => (
                    <option key={exposicion.id} value={String(exposicion.id)}>
                      {exposicion.title}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <Controller
              control={control}
              name="visitDate"
              render={({ field }) => (
                <DatePicker
                  id="taquilla-visita-fecha"
                  label="Fecha de visita"
                  required
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.visitDate?.message}
                  min={
                    seleccionada?.type === "temporary"
                      ? (seleccionada.startDate ?? undefined)
                      : undefined
                  }
                  max={
                    seleccionada?.type === "temporary"
                      ? (seleccionada.endDate ?? undefined)
                      : undefined
                  }
                  description={
                    seleccionada?.type === "temporary" &&
                    seleccionada.startDate &&
                    seleccionada.endDate
                      ? `Disponible del ${formatearFecha(seleccionada.startDate)} al ${formatearFecha(seleccionada.endDate)}.`
                      : "Elige el día de la visita guiada."
                  }
                />
              )}
            />

            <div className="flex justify-end">
              <Button type="submit" size="lg">
                Continuar a idioma y tour
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

type PasoIdiomaTourProps = {
  idiomas: IdiomaVisitaUI[];
  tours: TourDisponibleTaquillaUI[] | null;
  cargandoTours: boolean;
  errorTours: string | null;
  visitDate: string;
  idiomaSeleccionado: IdiomaVisitaUI | null;
  valoresIniciales: DatosIdiomaTourVisita;
  onCambiarIdioma: (valor: string) => void;
  onReintentar: () => void;
  onCambiarFecha: () => void;
  onVolver: () => void;
  onSiguiente: (datos: DatosIdiomaTourVisita) => void;
};

function PasoIdiomaTour({
  idiomas,
  tours,
  cargandoTours,
  errorTours,
  visitDate,
  idiomaSeleccionado,
  valoresIniciales,
  onCambiarIdioma,
  onReintentar,
  onCambiarFecha,
  onVolver,
  onSiguiente,
}: PasoIdiomaTourProps) {
  const esquema = useMemo(
    () => crearEsquemaIdiomaTourVisita(idiomas, tours ?? []),
    [idiomas, tours],
  );
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<DatosIdiomaTourVisita>({
    resolver: zodResolver(esquema),
    defaultValues: valoresIniciales,
  });
  const languageId = useWatch({ control, name: "languageId" });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Idioma y tour guiado</CardTitle>
        <CardDescription>
          Fecha de visita: {formatearFecha(visitDate)}. Elige el idioma y un
          tour con cupo disponible para esa fecha.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          onSubmit={handleSubmit(onSiguiente)}
          className="flex flex-col gap-5"
        >
          {idiomas.length === 0 ? (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              No hay idiomas disponibles para visitas guiadas en este momento.
            </p>
          ) : (
            <FormField
              id="taquilla-visita-idioma"
              label="Idioma"
              required
              error={errors.languageId?.message}
              description="Idioma en que se realizará la visita guiada."
            >
              {(controlProps) => (
                <select
                  {...controlProps}
                  {...register("languageId", {
                    onChange: (evento) => {
                      setValue("tourId", "");
                      onCambiarIdioma(evento.target.value);
                    },
                  })}
                  className={ESTILO_SELECT}
                >
                  <option value="">Selecciona un idioma</option>
                  {idiomas.map((idioma) => (
                    <option key={idioma.id} value={String(idioma.id)}>
                      {etiquetaIdioma(idioma.tag)}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
          )}

          {!languageId ? (
            <p className="text-sm leading-6 text-muted-foreground">
              Selecciona un idioma para consultar los tours disponibles en la
              fecha elegida.
            </p>
          ) : null}

          {languageId && cargandoTours ? (
            <div
              role="status"
              aria-busy="true"
              className="flex flex-col gap-2"
            >
              <span className="text-sm text-muted-foreground">
                Buscando tours disponibles…
              </span>
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : null}

          {languageId && !cargandoTours && errorTours ? (
            <div
              role="alert"
              className="flex flex-col items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              <span className="flex items-start gap-2">
                <CircleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>{errorTours}</span>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onReintentar}
              >
                Reintentar
              </Button>
            </div>
          ) : null}

          {languageId &&
          !cargandoTours &&
          !errorTours &&
          tours &&
          tours.length === 0 ? (
            <div
              role="status"
              className="flex flex-col items-start gap-3 rounded-lg border border-border bg-muted/40 p-4 text-sm"
            >
              <p className="font-medium">
                No hay tours disponibles para esta fecha e idioma.
              </p>
              <p className="text-muted-foreground">
                No encontramos tours el {formatearFecha(visitDate)} en{" "}
                {idiomaSeleccionado
                  ? etiquetaIdioma(idiomaSeleccionado.tag)
                  : "el idioma elegido"}
                . Puedes cambiar la fecha de visita o probar con otro idioma.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCambiarFecha}
                >
                  Cambiar fecha
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    document.getElementById("taquilla-visita-idioma")?.focus()
                  }
                >
                  Probar otro idioma
                </Button>
              </div>
            </div>
          ) : null}

          {languageId &&
          !cargandoTours &&
          !errorTours &&
          tours &&
          tours.length > 0 ? (
            <FieldSet>
              <FieldLegend>Tours disponibles</FieldLegend>
              <Controller
                control={control}
                name="tourId"
                render={({ field }) => (
                  <RadioGroup
                    name={field.name}
                    aria-label="Tours disponibles"
                    value={field.value}
                    onValueChange={field.onChange}
                    className="gap-3"
                  >
                    {tours.map((tour) => (
                      <label
                        key={tour.id}
                        className="flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 has-data-checked:border-primary/50 has-data-checked:bg-primary/5"
                      >
                        <RadioGroupItem
                          value={String(tour.id)}
                          className="mt-0.5"
                        />
                        <span className="flex flex-1 flex-col gap-1">
                          <span className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-medium">
                              {tour.guia.names} {tour.guia.surnames}
                            </span>
                            <Badge variant="secondary">
                              {tour.cupoRestante === 1
                                ? "1 cupo disponible"
                                : `${tour.cupoRestante} cupos disponibles`}
                            </Badge>
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {diaLegible(tour.horario.day)} ·{" "}
                            {formatearHora(tour.horario.startTime)} –{" "}
                            {formatearHora(tour.horario.endTime)}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            Cupo máximo {tour.maxCapacity} · Cupo restante{" "}
                            {tour.cupoRestante}
                          </span>
                        </span>
                      </label>
                    ))}
                  </RadioGroup>
                )}
              />
              {errors.tourId?.message ? (
                <p
                  role="alert"
                  className="flex items-center gap-1.5 text-sm text-destructive"
                >
                  <CircleAlert
                    aria-hidden="true"
                    className="size-4 shrink-0"
                  />
                  {errors.tourId.message}
                </p>
              ) : null}
            </FieldSet>
          ) : null}

          {errors.tourId?.message &&
          (!tours || tours.length === 0) &&
          !cargandoTours &&
          !errorTours ? (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-sm text-destructive"
            >
              <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
              {errors.tourId.message}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={onVolver}
            >
              <ArrowLeft data-icon="inline-start" aria-hidden="true" />
              Volver
            </Button>
            <Button type="submit" size="lg" disabled={cargandoTours}>
              Continuar a tipo y cantidad
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

type PasoTipoCantidadVisitaProps = {
  tiposEntrada: TipoEntrada[];
  tour: TourDisponibleTaquillaUI;
  cupoRestante: number;
  valoresIniciales: DatosTipoCantidadVisita;
  onVolver: () => void;
  onSiguiente: (datos: DatosTipoCantidadVisita) => void;
};

function PasoTipoCantidadVisita({
  tiposEntrada,
  tour,
  cupoRestante,
  valoresIniciales,
  onVolver,
  onSiguiente,
}: PasoTipoCantidadVisitaProps) {
  const esquema = useMemo(
    () => crearEsquemaTipoCantidadVisita(tiposEntrada, cupoRestante),
    [tiposEntrada, cupoRestante],
  );
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DatosTipoCantidadVisita>({
    resolver: zodResolver(esquema),
    defaultValues: valoresIniciales,
  });
  const maxCantidad = Math.min(
    CANTIDAD_MAXIMA_ENTRADAS,
    Math.max(1, cupoRestante),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tipo de entrada y cantidad</CardTitle>
        <CardDescription>
          Tour de {tour.guia.names} {tour.guia.surnames} el{" "}
          {diaLegible(tour.horario.day)} de{" "}
          {formatearHora(tour.horario.startTime)} a{" "}
          {formatearHora(tour.horario.endTime)}.{" "}
          {cupoRestante === 1
            ? "Queda 1 cupo disponible."
            : `Quedan ${cupoRestante} cupos disponibles.`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {tiposEntrada.length === 0 ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            No hay tipos de entrada disponibles en este momento.
          </p>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit(onSiguiente)}
            className="flex flex-col gap-5"
          >
            <FormField
              id="taquilla-visita-tipo-entrada"
              label="Tipo de entrada"
              error={errors.ticketTypeId?.message}
              required
            >
              {(control) => (
                <select
                  {...control}
                  {...register("ticketTypeId")}
                  className={ESTILO_SELECT}
                >
                  <option value="">Selecciona un tipo de entrada</option>
                  {tiposEntrada.map((tipo) => (
                    <option key={tipo.id} value={String(tipo.id)}>
                      {tipo.discountPercentage > 0
                        ? `${tipo.tag} (${tipo.discountPercentage} % de descuento)`
                        : tipo.tag}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField
              id="taquilla-visita-cantidad"
              label="Cantidad de visitantes"
              error={errors.cantidad?.message}
              required
              description={`Mínimo 1 y máximo ${maxCantidad} (cupo restante del tour y límite de ${CANTIDAD_MAXIMA_ENTRADAS} por reserva).`}
            >
              {(control) => (
                <Input
                  {...control}
                  {...register("cantidad")}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={maxCantidad}
                  step={1}
                  className="max-w-32"
                />
              )}
            </FormField>

            <div className="flex flex-wrap justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={onVolver}
              >
                <ArrowLeft data-icon="inline-start" aria-hidden="true" />
                Volver
              </Button>
              <Button type="submit" size="lg">
                Continuar a visitantes
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

type PasoVisitantesProps = {
  cantidad: number;
  visitantesIniciales: VisitanteFormulario[];
  onVolver: () => void;
  onSiguiente: (datos: DatosVisitantes) => void;
};

function PasoVisitantes({
  cantidad,
  visitantesIniciales,
  onVolver,
  onSiguiente,
}: PasoVisitantesProps) {
  const esquema = useMemo(() => crearEsquemaVisitantes(cantidad), [cantidad]);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DatosVisitantes>({
    resolver: zodResolver(esquema),
    defaultValues: {
      visitantes: Array.from(
        { length: cantidad },
        (_, indice) => visitantesIniciales[indice] ?? visitanteVacio(),
      ),
    },
  });

  const hayErroresVisitantes =
    Array.isArray(errors.visitantes) &&
    errors.visitantes.some((visitante) => Boolean(visitante));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Datos de cada visitante</CardTitle>
        <CardDescription>
          Registra nombres y apellidos de {cantidad}{" "}
          {cantidad === 1 ? "persona" : "personas"}. Cada boleto llevará su
          propio serial firmado y código QR.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          onSubmit={handleSubmit(onSiguiente)}
          className="flex flex-col gap-5"
        >
          {hayErroresVisitantes ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              <CircleAlert
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <span>
                Revisa los datos marcados de cada visitante antes de continuar.
              </span>
            </div>
          ) : null}

          {Array.from({ length: cantidad }, (_, indice) => (
            <fieldset
              key={indice}
              className="flex flex-col gap-4 rounded-xl border p-4 sm:p-5"
            >
              <legend className="px-1 font-heading text-xl font-semibold">
                Visitante {indice + 1}
              </legend>
              <FormField
                id={`taquilla-visita-visitante-${indice}-nombres`}
                label="Nombres"
                required
                error={errors.visitantes?.[indice]?.names?.message}
              >
                {(control) => (
                  <Input
                    {...control}
                    {...register(`visitantes.${indice}.names`)}
                    type="text"
                    autoComplete="off"
                    maxLength={LONGITUD_MAXIMA_NOMBRE}
                  />
                )}
              </FormField>
              <FormField
                id={`taquilla-visita-visitante-${indice}-apellidos`}
                label="Apellidos"
                required
                error={errors.visitantes?.[indice]?.surnames?.message}
              >
                {(control) => (
                  <Input
                    {...control}
                    {...register(`visitantes.${indice}.surnames`)}
                    type="text"
                    autoComplete="off"
                    maxLength={LONGITUD_MAXIMA_NOMBRE}
                  />
                )}
              </FormField>
            </fieldset>
          ))}

          <div className="flex flex-wrap justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={onVolver}
            >
              <ArrowLeft data-icon="inline-start" aria-hidden="true" />
              Volver
            </Button>
            <Button type="submit" size="lg">
              Continuar al resumen
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

type PasoResumenPagoVisitaProps = {
  exposicion: ExposicionVenta;
  tipoEntrada: TipoEntrada;
  tour: TourDisponibleTaquillaUI;
  idioma: IdiomaVisitaUI;
  fechaVisita: string;
  visitantes: VisitanteFormulario[];
  procesando: boolean;
  errorPago: string | null;
  onVolver: () => void;
  onPagar: (resultado: "aprobado" | "rechazado") => Promise<void>;
};

function PasoResumenPagoVisita({
  exposicion,
  tipoEntrada,
  tour,
  idioma,
  fechaVisita,
  visitantes,
  procesando,
  errorPago,
  onVolver,
  onPagar,
}: PasoResumenPagoVisitaProps) {
  const {
    control,
    handleSubmit,
  } = useForm<DatosPagoTaquilla>({
    resolver: zodResolver(esquemaPagoTaquilla),
    defaultValues: { resultadoPagoForzado: "aprobado" },
  });

  const precio = calcularPrecioEntrada(
    exposicion.ticketPrice,
    tipoEntrada.discountPercentage,
  );
  const total = redondearImporte(precio.final * visitantes.length);

  function enviar(evento: React.FormEvent<HTMLFormElement>) {
    void handleSubmit(async (datos) => {
      await onPagar(datos.resultadoPagoForzado);
    })(evento);
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader>
          <CardTitle>Resumen de la reserva</CardTitle>
          <CardDescription>
            Verifica el tour, los visitantes y los precios antes de procesar el
            pago simulado.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <dl className="grid gap-3 rounded-lg bg-muted/50 p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Exposición</dt>
              <dd className="font-medium">{exposicion.title}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Fecha de visita</dt>
              <dd className="font-medium">{formatearFecha(fechaVisita)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Guía</dt>
              <dd className="font-medium">
                {tour.guia.names} {tour.guia.surnames}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Día y horario</dt>
              <dd className="font-medium">
                {diaLegible(tour.horario.day)} ·{" "}
                {formatearHora(tour.horario.startTime)} –{" "}
                {formatearHora(tour.horario.endTime)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Idioma</dt>
              <dd className="font-medium">{etiquetaIdioma(idioma.tag)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Tipo de entrada</dt>
              <dd className="font-medium">
                {tipoEntrada.discountPercentage > 0
                  ? `${tipoEntrada.tag} (${tipoEntrada.discountPercentage} % de descuento)`
                  : tipoEntrada.tag}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Precio unitario</dt>
              <dd className="font-medium">
                {formatearPrecio(precio.unitario)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Descuento por boleto</dt>
              <dd className="font-medium">
                {precio.descuento > 0
                  ? `− ${formatearPrecio(precio.descuento)}`
                  : "Sin descuento"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Precio final por boleto</dt>
              <dd className="font-medium">{formatearPrecio(precio.final)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Visitantes</dt>
              <dd className="font-medium">{visitantes.length}</dd>
            </div>
          </dl>

          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">Visitantes</p>
            <ol className="flex flex-col gap-1.5 rounded-lg border p-4 text-sm">
              {visitantes.map((visitante, indice) => (
                <li key={indice}>
                  {indice + 1}. {visitante.names} {visitante.surnames}
                </li>
              ))}
            </ol>
          </div>

          <div className="flex items-baseline justify-between gap-3 border-t pt-4">
            <span className="text-base font-medium">Total a pagar</span>
            <span className="font-heading text-3xl font-semibold">
              {formatearPrecio(total)}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pago simulado</CardTitle>
          <CardDescription>
            Elige el resultado del pago simulado. Si se aprueba, se emiten los
            boletos con su serial firmado y código QR y se notifica al guía en
            «Mis visitas».
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form noValidate onSubmit={enviar} className="flex flex-col gap-5">
            <FieldSet>
              <FieldLegend>Resultado del pago simulado</FieldLegend>
              <Controller
                control={control}
                name="resultadoPagoForzado"
                render={({ field }) => (
                  <RadioGroup
                    name={field.name}
                    aria-label="Resultado del pago simulado"
                    value={field.value}
                    onValueChange={(valor) => {
                      if (valor === "aprobado" || valor === "rechazado") {
                        field.onChange(valor);
                      }
                    }}
                    disabled={procesando}
                    className="gap-3"
                  >
                    <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
                      <RadioGroupItem value="aprobado" className="mt-0.5" />
                      <span className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium">
                          Pago aprobado
                        </span>
                        <span className="text-sm text-muted-foreground">
                          Simula un cobro exitoso y emite los boletos de la
                          visita guiada.
                        </span>
                      </span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
                      <RadioGroupItem value="rechazado" className="mt-0.5" />
                      <span className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium">
                          Pago rechazado
                        </span>
                        <span className="text-sm text-muted-foreground">
                          Simula un rechazo sin guardar ningún boleto ni
                          consumir cupo.
                        </span>
                      </span>
                    </label>
                  </RadioGroup>
                )}
              />
            </FieldSet>

            <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
              <Info
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-primary"
              />
              <span>
                No ingreses datos de tarjeta ni información bancaria. Esta
                reserva usa una pasarela de pago simulada.
              </span>
            </p>

            {errorPago ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                <CircleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>{errorPago}</span>
              </div>
            ) : null}

            <div className="flex flex-wrap justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={procesando}
                onClick={onVolver}
              >
                <ArrowLeft data-icon="inline-start" aria-hidden="true" />
                Volver al resumen
              </Button>
              <Button type="submit" size="lg" disabled={procesando}>
                <CreditCard data-icon="inline-start" aria-hidden="true" />
                {procesando
                  ? "Procesando pago…"
                  : "Confirmar pago y emitir boletos"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export { GestionReservaVisita };
