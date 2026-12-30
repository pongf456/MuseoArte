"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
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
  etiquetaIdioma,
  formatearHora,
  type DiaSemana,
  ETIQUETAS_DIA,
} from "@/modules/guias/domain";
import {
  CANTIDAD_MAXIMA_ENTRADAS,
  LONGITUD_MAXIMA_NOMBRE,
  calcularPrecioEntrada,
  esExposicionVendible,
  esFechaISOValida,
  redondearImporte,
  validarCantidadReserva,
  type ExposicionVenta,
  type TipoEntrada,
} from "@/modules/ventas/domain";
import { ConfirmacionReservaVisitas } from "./confirmacion-reserva";
import { ResumenReservaVisita } from "./resumen-reserva";
import type {
  AccionConsultarTours,
  AccionReservarVisita,
  BoletoReservaConfirmacionUI,
  IdiomaReservaUI,
  OpcionesReservaVisitasUI,
  RespuestaReservaUI,
  TourConfirmacionUI,
  TourDisponibleUI,
} from "./tipos";

type Paso = 1 | 2 | 3 | 4 | 5;

type VisitanteFormulario = { names: string; surnames: string };

type ErroresPaso1 = { exhibitionId?: string; visitDate?: string };
type ErroresPaso2 = { languageId?: string; tourId?: string };
type ErroresPaso3 = { ticketTypeId?: string; cantidad?: string };
type ErroresVisitantes = Record<number, { names?: string; surnames?: string }>;

type Confirmacion = {
  boletos: BoletoReservaConfirmacionUI[];
  total: number;
  idTransaccion: string;
  tour: TourConfirmacionUI;
  exposicionTitulo: string;
  fechaVisita: string;
};

const PASOS: { numero: Paso; etiqueta: string }[] = [
  { numero: 1, etiqueta: "Exposición y fecha" },
  { numero: 2, etiqueta: "Idioma y tour" },
  { numero: 3, etiqueta: "Entradas y visitantes" },
  { numero: 4, etiqueta: "Pago" },
  { numero: 5, etiqueta: "Confirmación" },
];

const ESTILO_SELECT =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30";

const visitanteVacio = (): VisitanteFormulario => ({ names: "", surnames: "" });

function diaLegible(day: number): string {
  return ETIQUETAS_DIA[day as DiaSemana] ?? "Día no disponible";
}

type AsistenteReservaVisitasProps = OpcionesReservaVisitasUI & {
  accionConsultarTours: AccionConsultarTours;
  accionReservar: AccionReservarVisita;
};

function AsistenteReservaVisitas({
  exposiciones,
  tiposEntrada,
  idiomas,
  accionConsultarTours,
  accionReservar,
}: AsistenteReservaVisitasProps) {
  const [paso, setPaso] = useState<Paso>(1);
  const [exhibitionId, setExhibitionId] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [languageId, setLanguageId] = useState("");
  const [tourId, setTourId] = useState("");
  const [tours, setTours] = useState<TourDisponibleUI[] | null>(null);
  const [cargandoTours, setCargandoTours] = useState(false);
  const [errorTours, setErrorTours] = useState<string | null>(null);
  const [ticketTypeId, setTicketTypeId] = useState("");
  const [cantidadTexto, setCantidadTexto] = useState("1");
  const [visitantes, setVisitantes] = useState<VisitanteFormulario[]>([
    visitanteVacio(),
  ]);
  const [erroresPaso1, setErroresPaso1] = useState<ErroresPaso1>({});
  const [erroresPaso2, setErroresPaso2] = useState<ErroresPaso2>({});
  const [erroresPaso3, setErroresPaso3] = useState<ErroresPaso3>({});
  const [erroresVisitantes, setErroresVisitantes] =
    useState<ErroresVisitantes>({});
  const [resultadoPagoForzado, setResultadoPagoForzado] = useState<
    "aprobado" | "rechazado"
  >("aprobado");
  const [procesando, setProcesando] = useState(false);
  const [errorReserva, setErrorReserva] = useState<string | null>(null);
  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null);
  const enviandoRef = useRef(false);
  const solicitudToursRef = useRef(0);
  const consultaKeyRef = useRef<string | null>(null);
  const idiomaSelectRef = useRef<HTMLSelectElement | null>(null);

  const cantidad = Number(cantidadTexto);
  const exposicionSeleccionada =
    exposiciones.find((exposicion) => String(exposicion.id) === exhibitionId) ??
    null;
  const idiomaSeleccionado =
    idiomas.find((idioma) => String(idioma.id) === languageId) ?? null;
  const tourSeleccionado =
    tours?.find((tour) => String(tour.id) === tourId) ?? null;
  const tipoSeleccionado =
    tiposEntrada.find((tipo) => String(tipo.id) === ticketTypeId) ?? null;
  const cupoRestanteTour =
    tourSeleccionado?.cupoRestante ?? CANTIDAD_MAXIMA_ENTRADAS;
  const maxCantidad = Math.min(
    CANTIDAD_MAXIMA_ENTRADAS,
    Math.max(1, cupoRestanteTour),
  );

  useEffect(() => {
    if (paso > 1) {
      document.getElementById("titulo-paso-reserva")?.focus();
    }
  }, [paso]);

  async function cargarTours(
    fecha: string,
    idioma: string,
    forzar = false,
  ) {
    if (!idioma || !esFechaISOValida(fecha)) return;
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
        languageId: Number(idioma),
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

  function cambiarExposicion(valor: string) {
    setExhibitionId(valor);
    setErroresPaso1((previos) => ({
      ...previos,
      exhibitionId: undefined,
      visitDate: undefined,
    }));
  }

  function cambiarFecha(valor: string) {
    setVisitDate(valor);
    setErroresPaso1((previos) => ({ ...previos, visitDate: undefined }));
    setTourId("");
    setTours(null);
    consultaKeyRef.current = null;
    setErrorTours(null);
  }

  function cambiarIdioma(valor: string) {
    setLanguageId(valor);
    setTourId("");
    setTours(null);
    consultaKeyRef.current = null;
    setErrorTours(null);
    setErroresPaso2((previos) => ({
      ...previos,
      languageId: undefined,
      tourId: undefined,
    }));
    if (valor) void cargarTours(visitDate, valor);
  }

  function reintentarTours() {
    setErrorTours(null);
    setTours(null);
    consultaKeyRef.current = null;
    if (languageId) void cargarTours(visitDate, languageId, true);
  }

  function cambiarTipoEntrada(valor: string) {
    setTicketTypeId(valor);
    setErroresPaso3((previos) => ({ ...previos, ticketTypeId: undefined }));
  }

  function cambiarCantidad(valor: string) {
    setCantidadTexto(valor);
    setErroresPaso3((previos) => ({ ...previos, cantidad: undefined }));
    const numero = Number(valor);
    if (
      Number.isInteger(numero) &&
      numero >= 1 &&
      numero <= CANTIDAD_MAXIMA_ENTRADAS
    ) {
      setVisitantes((previos) =>
        Array.from(
          { length: numero },
          (_, indice) => previos[indice] ?? visitanteVacio(),
        ),
      );
    }
  }

  function cambiarVisitante(
    indice: number,
    campo: keyof VisitanteFormulario,
    valor: string,
  ) {
    setVisitantes((previos) =>
      previos.map((visitante, i) =>
        i === indice ? { ...visitante, [campo]: valor } : visitante,
      ),
    );
    setErroresVisitantes((previos) => {
      if (!previos[indice]?.[campo]) return previos;
      return {
        ...previos,
        [indice]: { ...previos[indice], [campo]: undefined },
      };
    });
  }

  function validarPaso1(): boolean {
    const errores: ErroresPaso1 = {};
    if (!exposicionSeleccionada) {
      errores.exhibitionId = "Selecciona una exposición disponible.";
    }
    if (!visitDate || !esFechaISOValida(visitDate)) {
      errores.visitDate = "Selecciona una fecha de visita válida.";
    } else if (
      exposicionSeleccionada &&
      !esExposicionVendible(exposicionSeleccionada, visitDate)
    ) {
      errores.visitDate =
        exposicionSeleccionada.type === "temporary"
          ? `La exposición solo está disponible entre ${formatearFecha(exposicionSeleccionada.startDate ?? "")} y ${formatearFecha(exposicionSeleccionada.endDate ?? "")}.`
          : "La exposición no está disponible para la fecha elegida.";
    }
    setErroresPaso1(errores);
    return Object.keys(errores).length === 0;
  }

  function continuarAIdiomaYTour(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!validarPaso1()) return;
    setErroresPaso2({});
    if (languageId) void cargarTours(visitDate, languageId);
    setPaso(2);
  }

  function validarPaso2(): boolean {
    const errores: ErroresPaso2 = {};
    if (!idiomaSeleccionado) {
      errores.languageId = "Selecciona un idioma para la visita.";
    }
    if (cargandoTours) {
      errores.tourId = "Espera a que carguen los tours disponibles.";
    } else if (!tourSeleccionado) {
      errores.tourId =
        tours && tours.length === 0
          ? "No hay tours disponibles para esta fecha e idioma."
          : "Selecciona un tour disponible.";
    }
    setErroresPaso2(errores);
    return Object.keys(errores).length === 0;
  }

  function continuarAEntradasYVisitantes(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!validarPaso2() || !tourSeleccionado) return;
    const maximo = Math.min(
      CANTIDAD_MAXIMA_ENTRADAS,
      tourSeleccionado.cupoRestante,
    );
    if (Number.isInteger(cantidad) && cantidad > maximo) {
      setCantidadTexto(String(maximo));
      setVisitantes((previos) =>
        Array.from(
          { length: maximo },
          (_, indice) => previos[indice] ?? visitanteVacio(),
        ),
      );
    }
    setErroresPaso3({});
    setErroresVisitantes({});
    setPaso(3);
  }

  function validarPaso3(): boolean {
    const errores: ErroresPaso3 = {};
    if (!tipoSeleccionado) {
      errores.ticketTypeId = "Selecciona un tipo de entrada.";
    }
    const errorCantidad = validarCantidadReserva(cantidad, cupoRestanteTour);
    if (errorCantidad) {
      errores.cantidad =
        Number.isInteger(cantidad) && cantidad >= 1 && cantidad <= CANTIDAD_MAXIMA_ENTRADAS
          ? errorCantidad
          : `Ingresa una cantidad entre 1 y ${CANTIDAD_MAXIMA_ENTRADAS}.`;
    }
    setErroresPaso3(errores);

    const erroresVis: ErroresVisitantes = {};
    visitantes.forEach((visitante, indice) => {
      const errorVisitante: { names?: string; surnames?: string } = {};
      const names = visitante.names.trim();
      const surnames = visitante.surnames.trim();
      if (names.length === 0) {
        errorVisitante.names = "Ingresa los nombres del visitante.";
      } else if (names.length > LONGITUD_MAXIMA_NOMBRE) {
        errorVisitante.names = `Máximo ${LONGITUD_MAXIMA_NOMBRE} caracteres.`;
      }
      if (surnames.length === 0) {
        errorVisitante.surnames = "Ingresa los apellidos del visitante.";
      } else if (surnames.length > LONGITUD_MAXIMA_NOMBRE) {
        errorVisitante.surnames = `Máximo ${LONGITUD_MAXIMA_NOMBRE} caracteres.`;
      }
      if (errorVisitante.names || errorVisitante.surnames) {
        erroresVis[indice] = errorVisitante;
      }
    });
    setErroresVisitantes(erroresVis);
    return (
      Object.keys(errores).length === 0 &&
      Object.keys(erroresVis).length === 0
    );
  }

  function continuarAlPago(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!validarPaso3()) return;
    setErrorReserva(null);
    setPaso(4);
  }

  async function pagar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (
      !exposicionSeleccionada ||
      !tipoSeleccionado ||
      !tourSeleccionado ||
      !idiomaSeleccionado
    ) {
      return;
    }
    if (procesando || enviandoRef.current) return;
    enviandoRef.current = true;
    setProcesando(true);
    setErrorReserva(null);

    let respuesta: RespuestaReservaUI;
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
        estado: "error",
        motivo:
          "No pudimos procesar la reserva. Tus datos se conservan; inténtalo de nuevo.",
      };
    }

    enviandoRef.current = false;
    setProcesando(false);

    if (respuesta.estado === "confirmada") {
      setConfirmacion({
        boletos: respuesta.boletos,
        total: respuesta.total,
        idTransaccion: respuesta.idTransaccion,
        tour: respuesta.tour,
        exposicionTitulo: exposicionSeleccionada.title,
        fechaVisita: visitDate,
      });
      setPaso(5);
      return;
    }

    setErrorReserva(respuesta.motivo);
  }

  function reiniciarReserva() {
    solicitudToursRef.current += 1;
    setPaso(1);
    setExhibitionId("");
    setVisitDate("");
    setLanguageId("");
    setTourId("");
    setTours(null);
    consultaKeyRef.current = null;
    setCargandoTours(false);
    setErrorTours(null);
    setTicketTypeId("");
    setCantidadTexto("1");
    setVisitantes([visitanteVacio()]);
    setErroresPaso1({});
    setErroresPaso2({});
    setErroresPaso3({});
    setErroresVisitantes({});
    setResultadoPagoForzado("aprobado");
    setErrorReserva(null);
    setConfirmacion(null);
    setProcesando(false);
    enviandoRef.current = false;
  }

  const pasosCompletados = (numero: Paso) => paso > numero;
  const pasoActual = PASOS.find((item) => item.numero === paso)!;

  return (
    <div
      className={`grid gap-8 lg:items-start ${
        paso < 5
          ? "lg:grid-cols-[minmax(0,1fr)_minmax(17rem,21rem)]"
          : ""
      }`}
    >
      <div className="flex flex-col gap-6">
        <nav aria-label="Pasos de la reserva" className="print:hidden">
          <ol className="grid gap-2 sm:grid-cols-5">
            {PASOS.map((item) => {
              const actual = paso === item.numero;
              const completado = pasosCompletados(item.numero);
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

        {paso < 5 ? (
          <section
            aria-labelledby="titulo-paso-reserva"
            className="flex flex-col gap-5"
          >
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-primary">
                Paso {paso} de {PASOS.length}
              </p>
              <h2
                id="titulo-paso-reserva"
                tabIndex={-1}
                className="font-heading text-3xl font-semibold outline-none sm:text-4xl"
              >
                {paso === 1
                  ? "Elige exposición y fecha"
                  : paso === 2
                    ? "Elige idioma y tour"
                    : paso === 3
                      ? "Entradas y visitantes"
                      : "Resumen y pago simulado"}
              </h2>
            </div>

            {paso === 1 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Datos de la visita</CardTitle>
                  <CardDescription>
                    Elige la exposición y la fecha en que deseas realizar la
                    visita guiada.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {exposiciones.length === 0 ? (
                    <p
                      role="alert"
                      className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                    >
                      No hay exposiciones disponibles para reserva en este
                      momento.
                    </p>
                  ) : (
                    <form
                      noValidate
                      onSubmit={continuarAIdiomaYTour}
                      className="flex flex-col gap-5"
                    >
                      <FormField
                        id="reserva-exposicion"
                        label="Exposición"
                        error={erroresPaso1.exhibitionId}
                        required
                        description={
                          exposicionSeleccionada
                            ? exposicionSeleccionada.type === "temporary"
                              ? `${ETIQUETAS_TIPO_EXPOSICION[exposicionSeleccionada.type]} · ${formatearRangoFechas(exposicionSeleccionada) ?? ""} · ${formatearPrecio(exposicionSeleccionada.ticketPrice)}`
                              : `${ETIQUETAS_TIPO_EXPOSICION[exposicionSeleccionada.type]} · ${formatearPrecio(exposicionSeleccionada.ticketPrice)}`
                            : "Selecciona la exposición que quieres visitar."
                        }
                      >
                        {(control) => (
                          <select
                            {...control}
                            value={exhibitionId}
                            onChange={(evento) =>
                              cambiarExposicion(evento.target.value)
                            }
                            className={ESTILO_SELECT}
                          >
                            <option value="">Selecciona una exposición</option>
                            {exposiciones.map((exposicion) => (
                              <option
                                key={exposicion.id}
                                value={String(exposicion.id)}
                              >
                                {exposicion.title}
                              </option>
                            ))}
                          </select>
                        )}
                      </FormField>

                      <DatePicker
                        id="reserva-fecha"
                        label="Fecha de visita"
                        required
                        value={visitDate}
                        onChange={cambiarFecha}
                        error={erroresPaso1.visitDate}
                        min={
                          exposicionSeleccionada?.type === "temporary"
                            ? (exposicionSeleccionada.startDate ?? undefined)
                            : undefined
                        }
                        max={
                          exposicionSeleccionada?.type === "temporary"
                            ? (exposicionSeleccionada.endDate ?? undefined)
                            : undefined
                        }
                        description={
                          exposicionSeleccionada?.type === "temporary" &&
                          exposicionSeleccionada.startDate &&
                          exposicionSeleccionada.endDate
                            ? `Disponible del ${formatearFecha(exposicionSeleccionada.startDate)} al ${formatearFecha(exposicionSeleccionada.endDate)}.`
                            : "Elige el día en que visitarás la exposición."
                        }
                      />

                      <div className="flex justify-end">
                        <Button type="submit" size="lg">
                          Continuar a idioma y tour
                          <ArrowRight
                            data-icon="inline-end"
                            aria-hidden="true"
                          />
                        </Button>
                      </div>
                    </form>
                  )}
                </CardContent>
              </Card>
            ) : null}

            {paso === 2 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Idioma y tour guiado</CardTitle>
                  <CardDescription>
                    Fecha de visita: {formatearFecha(visitDate)}. Elige el
                    idioma y un tour con cupo disponible.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form
                    noValidate
                    onSubmit={continuarAEntradasYVisitantes}
                    className="flex flex-col gap-5"
                  >
                    {idiomas.length === 0 ? (
                      <p
                        role="alert"
                        className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                      >
                        No hay idiomas disponibles para visitas guiadas en este
                        momento.
                      </p>
                    ) : (
                      <FormField
                        id="reserva-idioma"
                        label="Idioma"
                        required
                        error={erroresPaso2.languageId}
                        description="Idioma en que se realizará la visita guiada."
                      >
                        {(control) => (
                          <select
                            {...control}
                            ref={idiomaSelectRef}
                            value={languageId}
                            onChange={(evento) =>
                              cambiarIdioma(evento.target.value)
                            }
                            className={ESTILO_SELECT}
                          >
                            <option value="">
                              Selecciona un idioma
                            </option>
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
                        Selecciona un idioma para consultar los tours
                        disponibles en la fecha elegida.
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
                          onClick={reintentarTours}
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
                          No encontramos tours el{" "}
                          {formatearFecha(visitDate)} en{" "}
                          {idiomaSeleccionado
                            ? etiquetaIdioma(idiomaSeleccionado.tag)
                            : "el idioma elegido"}
                          . Puedes cambiar la fecha de visita o probar con otro
                          idioma.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setPaso(1)}
                          >
                            Cambiar fecha
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() => idiomaSelectRef.current?.focus()}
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
                        <RadioGroup
                          name="tourId"
                          aria-label="Tours disponibles"
                          value={tourId}
                          onValueChange={(valor) => {
                            setTourId(valor);
                            setErroresPaso2((previos) => ({
                              ...previos,
                              tourId: undefined,
                            }));
                          }}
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
                        {erroresPaso2.tourId ? (
                          <p
                            role="alert"
                            className="flex items-center gap-1.5 text-sm text-destructive"
                          >
                            <CircleAlert
                              aria-hidden="true"
                              className="size-4 shrink-0"
                            />
                            {erroresPaso2.tourId}
                          </p>
                        ) : null}
                      </FieldSet>
                    ) : null}

                    {erroresPaso2.tourId &&
                    (!tours || tours.length === 0) &&
                    !cargandoTours &&
                    !errorTours ? (
                      <p
                        role="alert"
                        className="flex items-center gap-1.5 text-sm text-destructive"
                      >
                        <CircleAlert
                          aria-hidden="true"
                          className="size-4 shrink-0"
                        />
                        {erroresPaso2.tourId}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap justify-between gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        onClick={() => setPaso(1)}
                      >
                        <ArrowLeft data-icon="inline-start" aria-hidden="true" />
                        Volver
                      </Button>
                      <Button
                        type="submit"
                        size="lg"
                        disabled={cargandoTours}
                      >
                        Continuar a entradas y visitantes
                        <ArrowRight data-icon="inline-end" aria-hidden="true" />
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            ) : null}

            {paso === 3 && tourSeleccionado ? (
              <Card>
                <CardHeader>
                  <CardTitle>Entradas y datos de los visitantes</CardTitle>
                  <CardDescription>
                    El tour de {tourSeleccionado.guia.names}{" "}
                    {tourSeleccionado.guia.surnames} tiene{" "}
                    {tourSeleccionado.cupoRestante === 1
                      ? "1 cupo restante"
                      : `${tourSeleccionado.cupoRestante} cupos restantes`}{" "}
                    para la fecha elegida. Se emitirá un boleto por visitante.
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
                      onSubmit={continuarAlPago}
                      className="flex flex-col gap-5"
                    >
                      <FormField
                        id="reserva-tipo-entrada"
                        label="Tipo de entrada"
                        required
                        error={erroresPaso3.ticketTypeId}
                      >
                        {(control) => (
                          <select
                            {...control}
                            value={ticketTypeId}
                            onChange={(evento) =>
                              cambiarTipoEntrada(evento.target.value)
                            }
                            className={ESTILO_SELECT}
                          >
                            <option value="">
                              Selecciona un tipo de entrada
                            </option>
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
                        id="reserva-cantidad"
                        label="Cantidad de visitantes"
                        required
                        error={erroresPaso3.cantidad}
                        description={`Mínimo 1 y máximo ${maxCantidad} (cupo restante del tour y límite de ${CANTIDAD_MAXIMA_ENTRADAS} por reserva).`}
                      >
                        {(control) => (
                          <Input
                            {...control}
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={maxCantidad}
                            step={1}
                            value={cantidadTexto}
                            onChange={(evento) =>
                              cambiarCantidad(evento.target.value)
                            }
                            className="max-w-32"
                          />
                        )}
                      </FormField>

                      {erroresVisitantes &&
                      Object.keys(erroresVisitantes).length > 0 ? (
                        <div
                          role="alert"
                          className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                        >
                          <CircleAlert
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0"
                          />
                          <span>
                            Revisa los datos marcados de cada visitante antes
                            de continuar.
                          </span>
                        </div>
                      ) : null}

                      {visitantes.map((visitante, indice) => (
                        <fieldset
                          key={indice}
                          className="flex flex-col gap-4 rounded-xl border p-4 sm:p-5"
                        >
                          <legend className="px-1 font-heading text-xl font-semibold">
                            Visitante {indice + 1}
                          </legend>
                          <FormField
                            id={`reserva-visitante-${indice}-nombres`}
                            label="Nombres"
                            required
                            error={erroresVisitantes[indice]?.names}
                          >
                            {(control) => (
                              <Input
                                {...control}
                                type="text"
                                autoComplete="off"
                                maxLength={LONGITUD_MAXIMA_NOMBRE}
                                value={visitante.names}
                                onChange={(evento) =>
                                  cambiarVisitante(
                                    indice,
                                    "names",
                                    evento.target.value,
                                  )
                                }
                              />
                            )}
                          </FormField>
                          <FormField
                            id={`reserva-visitante-${indice}-apellidos`}
                            label="Apellidos"
                            required
                            error={erroresVisitantes[indice]?.surnames}
                          >
                            {(control) => (
                              <Input
                                {...control}
                                type="text"
                                autoComplete="off"
                                maxLength={LONGITUD_MAXIMA_NOMBRE}
                                value={visitante.surnames}
                                onChange={(evento) =>
                                  cambiarVisitante(
                                    indice,
                                    "surnames",
                                    evento.target.value,
                                  )
                                }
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
                          onClick={() => setPaso(2)}
                        >
                          <ArrowLeft
                            data-icon="inline-start"
                            aria-hidden="true"
                          />
                          Volver
                        </Button>
                        <Button type="submit" size="lg">
                          Continuar al pago
                          <ArrowRight
                            data-icon="inline-end"
                            aria-hidden="true"
                          />
                        </Button>
                      </div>
                    </form>
                  )}
                </CardContent>
              </Card>
            ) : null}

            {paso === 4 &&
            exposicionSeleccionada &&
            tipoSeleccionado &&
            tourSeleccionado &&
            idiomaSeleccionado ? (
              <PasoPagoReserva
                exposicion={exposicionSeleccionada}
                tipoEntrada={tipoSeleccionado}
                fechaVisita={visitDate}
                idioma={idiomaSeleccionado}
                tour={tourSeleccionado}
                cantidad={cantidad}
                visitantes={visitantes}
                resultadoPagoForzado={resultadoPagoForzado}
                onCambiarResultado={setResultadoPagoForzado}
                onVolver={() => {
                  setErrorReserva(null);
                  setPaso(3);
                }}
                onPagar={pagar}
                procesando={procesando}
                errorReserva={errorReserva}
              />
            ) : null}
          </section>
        ) : null}

        {paso === 5 && confirmacion ? (
          <section
            aria-label="Confirmación de reserva"
            className="flex flex-col gap-5"
          >
            <ConfirmacionReservaVisitas
              boletos={confirmacion.boletos}
              total={confirmacion.total}
              idTransaccion={confirmacion.idTransaccion}
              tour={confirmacion.tour}
              exposicionTitulo={confirmacion.exposicionTitulo}
              fechaVisita={confirmacion.fechaVisita}
              onNuevaReserva={reiniciarReserva}
            />
          </section>
        ) : null}
      </div>

      {paso < 5 ? (
        <ResumenReservaVisita
          exposicion={exposicionSeleccionada}
          fechaVisita={visitDate}
          idioma={idiomaSeleccionado}
          tour={tourSeleccionado}
          tipoEntrada={tipoSeleccionado}
          cantidad={Number.isInteger(cantidad) ? cantidad : 0}
        />
      ) : null}

      <span className="sr-only" aria-live="polite">
        Paso {paso} de {PASOS.length}: {pasoActual.etiqueta}
      </span>
    </div>
  );
}

type PasoPagoReservaProps = {
  exposicion: ExposicionVenta;
  tipoEntrada: TipoEntrada;
  fechaVisita: string;
  idioma: IdiomaReservaUI;
  tour: TourDisponibleUI;
  cantidad: number;
  visitantes: VisitanteFormulario[];
  resultadoPagoForzado: "aprobado" | "rechazado";
  onCambiarResultado: (valor: "aprobado" | "rechazado") => void;
  onVolver: () => void;
  onPagar: (evento: FormEvent<HTMLFormElement>) => void;
  procesando: boolean;
  errorReserva: string | null;
};

function PasoPagoReserva({
  exposicion,
  tipoEntrada,
  fechaVisita,
  idioma,
  tour,
  cantidad,
  visitantes,
  resultadoPagoForzado,
  onCambiarResultado,
  onVolver,
  onPagar,
  procesando,
  errorReserva,
}: PasoPagoReservaProps) {
  const precio = calcularPrecioEntrada(
    exposicion.ticketPrice,
    tipoEntrada.discountPercentage,
  );
  const total = redondearImporte(precio.final * cantidad);

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader>
          <CardTitle>Detalle de la reserva</CardTitle>
          <CardDescription>
            Revisa los datos de tu reserva. El pago es simulado: no se piden
            datos bancarios reales ni se realiza ningún cargo.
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
              <dt className="text-muted-foreground">Cupo restante</dt>
              <dd className="font-medium">{tour.cupoRestante}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Tipo de entrada</dt>
              <dd className="font-medium">
                {tipoEntrada.tag}
                {tipoEntrada.discountPercentage > 0
                  ? ` (${tipoEntrada.discountPercentage} % de descuento)`
                  : ""}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Visitantes</dt>
              <dd className="font-medium">{cantidad}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Precio unitario</dt>
              <dd className="font-medium">
                {formatearPrecio(precio.unitario)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">
                Precio final por boleto
              </dt>
              <dd className="font-medium">{formatearPrecio(precio.final)}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">Nombres de visitantes</dt>
              <dd className="font-medium">
                {visitantes
                  .map(
                    (visitante) =>
                      `${visitante.names.trim()} ${visitante.surnames.trim()}`,
                  )
                  .join(", ")}
              </dd>
            </div>
          </dl>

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
            Elige el resultado que quieres simular para demostrar los flujos de
            reserva.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form noValidate onSubmit={onPagar} className="flex flex-col gap-5">
            <FieldSet>
              <FieldLegend>Resultado del pago simulado</FieldLegend>
              <RadioGroup
                name="resultadoPago"
                aria-label="Resultado del pago simulado"
                value={resultadoPagoForzado}
                onValueChange={(valor) => {
                  if (valor === "aprobado" || valor === "rechazado") {
                    onCambiarResultado(valor);
                  }
                }}
                className="gap-3"
              >
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
                  <RadioGroupItem value="aprobado" className="mt-0.5" />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium">Pago aprobado</span>
                    <span className="text-sm text-muted-foreground">
                      Simula un cobro exitoso y emite los boletos de la visita
                      guiada.
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
                  <RadioGroupItem value="rechazado" className="mt-0.5" />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium">Pago rechazado</span>
                    <span className="text-sm text-muted-foreground">
                      Simula un rechazo sin guardar ningún boleto ni consumir
                      cupo.
                    </span>
                  </span>
                </label>
              </RadioGroup>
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

            {errorReserva ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                <CircleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>{errorReserva}</span>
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
                Volver
              </Button>
              <Button type="submit" size="lg" disabled={procesando}>
                <CreditCard data-icon="inline-start" aria-hidden="true" />
                {procesando
                  ? "Procesando pago…"
                  : "Pagar y confirmar reserva"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export { AsistenteReservaVisitas };
