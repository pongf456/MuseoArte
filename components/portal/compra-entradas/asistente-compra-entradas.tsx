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
import { ETIQUETAS_TIPO_EXPOSICION } from "@/lib/portal/etiquetas";
import {
  formatearFecha,
  formatearPrecio,
  formatearRangoFechas,
} from "@/lib/portal/formato";
import {
  CANTIDAD_MAXIMA_ENTRADAS,
  LONGITUD_MAXIMA_NOMBRE,
  calcularPrecioEntrada,
  esExposicionVendible,
  esFechaISOValida,
  redondearImporte,
  type ExposicionVenta,
  type TipoEntrada,
} from "@/modules/ventas/domain";
import { ConfirmacionBoletos } from "./confirmacion-boletos";
import { ResumenCompra } from "@/components/resumen-compra";
import type {
  AccionComprarEntrada,
  BoletoConfirmacionUI,
  OpcionesCompraEntrada,
  RespuestaCompraUI,
} from "./tipos";

type Paso = 1 | 2 | 3 | 4;

type VisitanteFormulario = { names: string; surnames: string };

type ErroresSeleccion = {
  exhibitionId?: string;
  visitDate?: string;
  ticketTypeId?: string;
  cantidad?: string;
};

type ErroresVisitantes = Record<
  number,
  { names?: string; surnames?: string }
>;

type Confirmacion = {
  boletos: BoletoConfirmacionUI[];
  total: number;
  idTransaccion: string;
};

const PASOS: { numero: Paso; etiqueta: string }[] = [
  { numero: 1, etiqueta: "Exposición y fecha" },
  { numero: 2, etiqueta: "Visitantes" },
  { numero: 3, etiqueta: "Pago" },
  { numero: 4, etiqueta: "Confirmación" },
];

const ESTILO_SELECT =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30";

const visitanteVacio = (): VisitanteFormulario => ({ names: "", surnames: "" });

type AsistenteCompraEntradasProps = OpcionesCompraEntrada & {
  accionComprar: AccionComprarEntrada;
};

function AsistenteCompraEntradas({
  exposiciones,
  tiposEntrada,
  accionComprar,
}: AsistenteCompraEntradasProps) {
  const [paso, setPaso] = useState<Paso>(1);
  const [exhibitionId, setExhibitionId] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [ticketTypeId, setTicketTypeId] = useState("");
  const [cantidadTexto, setCantidadTexto] = useState("1");
  const [visitantes, setVisitantes] = useState<VisitanteFormulario[]>([
    visitanteVacio(),
  ]);
  const [erroresSeleccion, setErroresSeleccion] =
    useState<ErroresSeleccion>({});
  const [erroresVisitantes, setErroresVisitantes] =
    useState<ErroresVisitantes>({});
  const [resultadoPagoForzado, setResultadoPagoForzado] = useState<
    "aprobado" | "rechazado"
  >("aprobado");
  const [procesando, setProcesando] = useState(false);
  const [errorCompra, setErrorCompra] = useState<string | null>(null);
  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null);
  const enviandoRef = useRef(false);

  const cantidad = Number(cantidadTexto);
  const exposicionSeleccionada =
    exposiciones.find((exposicion) => String(exposicion.id) === exhibitionId) ??
    null;
  const tipoSeleccionado =
    tiposEntrada.find((tipo) => String(tipo.id) === ticketTypeId) ?? null;

  useEffect(() => {
    if (paso > 1) {
      document.getElementById("titulo-paso-compra")?.focus();
    }
  }, [paso]);

  function cambiarExposicion(valor: string) {
    setExhibitionId(valor);
    setErroresSeleccion((previos) => ({
      ...previos,
      exhibitionId: undefined,
      visitDate: undefined,
    }));
  }

  function cambiarFecha(valor: string) {
    setVisitDate(valor);
    setErroresSeleccion((previos) => ({ ...previos, visitDate: undefined }));
  }

  function cambiarTipoEntrada(valor: string) {
    setTicketTypeId(valor);
    setErroresSeleccion((previos) => ({
      ...previos,
      ticketTypeId: undefined,
    }));
  }

  function cambiarCantidad(valor: string) {
    setCantidadTexto(valor);
    setErroresSeleccion((previos) => ({ ...previos, cantidad: undefined }));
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

  function validarPasoSeleccion(): boolean {
    const errores: ErroresSeleccion = {};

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

    if (!tipoSeleccionado) {
      errores.ticketTypeId = "Selecciona un tipo de entrada.";
    }

    if (
      !Number.isInteger(cantidad) ||
      cantidad < 1 ||
      cantidad > CANTIDAD_MAXIMA_ENTRADAS
    ) {
      errores.cantidad = `Ingresa una cantidad entre 1 y ${CANTIDAD_MAXIMA_ENTRADAS}.`;
    }

    setErroresSeleccion(errores);
    return Object.keys(errores).length === 0;
  }

  function continuarAVisitantes(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!validarPasoSeleccion()) return;
    setVisitantes((previos) =>
      Array.from(
        { length: cantidad },
        (_, indice) => previos[indice] ?? visitanteVacio(),
      ),
    );
    setPaso(2);
  }

  function validarVisitantes(): boolean {
    const errores: ErroresVisitantes = {};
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
        errores[indice] = errorVisitante;
      }
    });
    setErroresVisitantes(errores);
    return Object.keys(errores).length === 0;
  }

  function continuarAlPago(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!validarVisitantes()) return;
    setErrorCompra(null);
    setPaso(3);
  }

  async function pagar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!exposicionSeleccionada || !tipoSeleccionado) return;
    if (procesando || enviandoRef.current) return;
    enviandoRef.current = true;
    setProcesando(true);
    setErrorCompra(null);

    let respuesta: RespuestaCompraUI;
    try {
      respuesta = await accionComprar({
        exhibitionId: exposicionSeleccionada.id,
        ticketTypeId: tipoSeleccionado.id,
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
          "No pudimos procesar la compra. Tus datos se conservan; inténtalo de nuevo.",
      };
    }

    enviandoRef.current = false;
    setProcesando(false);

    if (respuesta.estado === "confirmada") {
      setConfirmacion({
        boletos: respuesta.boletos,
        total: respuesta.total,
        idTransaccion: respuesta.idTransaccion,
      });
      setPaso(4);
      return;
    }

    setErrorCompra(respuesta.motivo);
  }

  function reiniciarCompra() {
    setPaso(1);
    setExhibitionId("");
    setVisitDate("");
    setTicketTypeId("");
    setCantidadTexto("1");
    setVisitantes([visitanteVacio()]);
    setErroresSeleccion({});
    setErroresVisitantes({});
    setResultadoPagoForzado("aprobado");
    setErrorCompra(null);
    setConfirmacion(null);
    setProcesando(false);
    enviandoRef.current = false;
  }

  const pasosCompletados = (numero: Paso) => paso > numero;
  const pasoActual = PASOS.find((item) => item.numero === paso)!;

  return (
    <div
      className={`grid gap-8 lg:items-start ${
        paso < 4
          ? "lg:grid-cols-[minmax(0,1fr)_minmax(17rem,21rem)]"
          : ""
      }`}
    >
      <div className="flex flex-col gap-6">
        <nav aria-label="Pasos de la compra" className="print:hidden">
          <ol className="grid gap-2 sm:grid-cols-4">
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

        {paso < 4 ? (
          <section
            aria-labelledby="titulo-paso-compra"
            className="flex flex-col gap-5"
          >
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-primary">
                Paso {paso} de {PASOS.length}
              </p>
              <h2
                id="titulo-paso-compra"
                tabIndex={-1}
                className="font-heading text-3xl font-semibold outline-none sm:text-4xl"
              >
                {paso === 1
                  ? "Elige tu visita"
                  : paso === 2
                    ? "Datos de los visitantes"
                    : "Resumen y pago simulado"}
              </h2>
            </div>

            {paso === 1 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Selección de la entrada</CardTitle>
                  <CardDescription>
                    Elige la exposición, la fecha de visita, el tipo de entrada
                    y cuántas personas visitarán el museo.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {exposiciones.length === 0 ? (
                    <p
                      role="alert"
                      className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                    >
                      No hay exposiciones disponibles para compra en este
                      momento.
                    </p>
                  ) : (
                    <form
                      noValidate
                      onSubmit={continuarAVisitantes}
                      className="flex flex-col gap-5"
                    >
                      <FormField
                        id="compra-exposicion"
                        label="Exposición"
                        error={erroresSeleccion.exhibitionId}
                        required
                        description={
                          exposicionSeleccionada
                            ? exposicionSeleccionada.type === "temporary"
                              ? `${etiquetaTipo(exposicionSeleccionada)} · ${formatearRangoFechas(exposicionSeleccionada) ?? ""} · ${formatearPrecio(exposicionSeleccionada.ticketPrice)}`
                              : `${etiquetaTipo(exposicionSeleccionada)} · ${formatearPrecio(exposicionSeleccionada.ticketPrice)}`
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
                        id="compra-fecha"
                        label="Fecha de visita"
                        required
                        value={visitDate}
                        onChange={cambiarFecha}
                        error={erroresSeleccion.visitDate}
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

                      {tiposEntrada.length === 0 ? (
                        <p
                          role="alert"
                          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                        >
                          No hay tipos de entrada disponibles en este momento.
                        </p>
                      ) : (
                        <FormField
                          id="compra-tipo-entrada"
                          label="Tipo de entrada"
                          required
                          error={erroresSeleccion.ticketTypeId}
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
                      )}

                      <FormField
                        id="compra-cantidad"
                        label="Cantidad de visitantes"
                        required
                        error={erroresSeleccion.cantidad}
                        description={`Mínimo 1 y máximo ${CANTIDAD_MAXIMA_ENTRADAS} entradas por compra. Se emitirá un boleto por visitante.`}
                      >
                        {(control) => (
                          <Input
                            {...control}
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={CANTIDAD_MAXIMA_ENTRADAS}
                            step={1}
                            value={cantidadTexto}
                            onChange={(evento) =>
                              cambiarCantidad(evento.target.value)
                            }
                            className="max-w-32"
                          />
                        )}
                      </FormField>

                      <div className="flex justify-end">
                        <Button type="submit" size="lg">
                          Continuar a visitantes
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
                  <CardTitle>Datos de cada visitante</CardTitle>
                  <CardDescription>
                    Ingresa nombres y apellidos de las {cantidad}{" "}
                    {cantidad === 1 ? "persona" : "personas"}. Se emitirá un
                    boleto por visitante.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form
                    noValidate
                    onSubmit={continuarAlPago}
                    className="flex flex-col gap-5"
                  >
                    {erroresVisitantes && Object.keys(erroresVisitantes).length > 0 ? (
                      <div
                        role="alert"
                        className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                      >
                        <CircleAlert
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0"
                        />
                        <span>
                          Revisa los datos marcados de cada visitante antes de
                          continuar.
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
                          id={`visitante-${indice}-nombres`}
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
                          id={`visitante-${indice}-apellidos`}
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
                        onClick={() => setPaso(1)}
                      >
                        <ArrowLeft data-icon="inline-start" aria-hidden="true" />
                        Volver
                      </Button>
                      <Button type="submit" size="lg">
                        Continuar al pago
                        <ArrowRight data-icon="inline-end" aria-hidden="true" />
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            ) : null}

            {paso === 3 && exposicionSeleccionada && tipoSeleccionado ? (
              <PasoPago
                exposicion={exposicionSeleccionada}
                tipoEntrada={tipoSeleccionado}
                fechaVisita={visitDate}
                cantidad={cantidad}
                visitantes={visitantes}
                resultadoPagoForzado={resultadoPagoForzado}
                onCambiarResultado={setResultadoPagoForzado}
                onVolver={() => {
                  setErrorCompra(null);
                  setPaso(2);
                }}
                onPagar={pagar}
                procesando={procesando}
                errorCompra={errorCompra}
              />
            ) : null}
          </section>
        ) : null}

        {paso === 4 && confirmacion ? (
          <section aria-label="Confirmación de compra" className="flex flex-col gap-5">
            <ConfirmacionBoletos
              boletos={confirmacion.boletos}
              total={confirmacion.total}
              idTransaccion={confirmacion.idTransaccion}
              onNuevaCompra={reiniciarCompra}
            />
          </section>
        ) : null}
      </div>

      {paso < 4 ? (
        <ResumenCompra
          exposicion={exposicionSeleccionada}
          fechaVisita={visitDate}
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

function etiquetaTipo(exposicion: ExposicionVenta): string {
  return ETIQUETAS_TIPO_EXPOSICION[exposicion.type];
}

type PasoPagoProps = {
  exposicion: ExposicionVenta;
  tipoEntrada: TipoEntrada;
  fechaVisita: string;
  cantidad: number;
  visitantes: VisitanteFormulario[];
  resultadoPagoForzado: "aprobado" | "rechazado";
  onCambiarResultado: (valor: "aprobado" | "rechazado") => void;
  onVolver: () => void;
  onPagar: (evento: FormEvent<HTMLFormElement>) => void;
  procesando: boolean;
  errorCompra: string | null;
};

function PasoPago({
  exposicion,
  tipoEntrada,
  fechaVisita,
  cantidad,
  visitantes,
  resultadoPagoForzado,
  onCambiarResultado,
  onVolver,
  onPagar,
  procesando,
  errorCompra,
}: PasoPagoProps) {
  const precio = calcularPrecioEntrada(
    exposicion.ticketPrice,
    tipoEntrada.discountPercentage,
  );
  const total = redondearImporte(precio.final * cantidad);

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader>
          <CardTitle>Detalle del pago</CardTitle>
          <CardDescription>
            Revisa los datos de tu compra. El pago es simulado: no se piden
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
              <dd className="font-medium">{formatearPrecio(precio.unitario)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Precio final por boleto</dt>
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
            compra.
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
                      Simula un cobro exitoso y emite los boletos.
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
                  <RadioGroupItem value="rechazado" className="mt-0.5" />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium">Pago rechazado</span>
                    <span className="text-sm text-muted-foreground">
                      Simula un rechazo sin guardar ningún boleto.
                    </span>
                  </span>
                </label>
              </RadioGroup>
            </FieldSet>

            <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
              <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                No ingreses datos de tarjeta ni información bancaria. Esta
                compra usa una pasarela de pago simulada.
              </span>
            </p>

            {errorCompra ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                <CircleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>{errorCompra}</span>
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
                  : "Pagar y confirmar compra"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export { AsistenteCompraEntradas };
