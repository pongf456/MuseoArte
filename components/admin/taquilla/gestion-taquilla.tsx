"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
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
import { Separator } from "@/components/ui/separator";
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
  redondearImporte,
  type ExposicionVenta,
  type TipoEntrada,
} from "@/modules/ventas/domain";
import { ComprobanteTaquilla } from "./comprobante-taquilla";
import {
  crearEsquemaExposicionFecha,
  crearEsquemaTipoCantidad,
  crearEsquemaVisitantes,
  esquemaPagoTaquilla,
  type DatosExposicionFecha,
  type DatosPagoTaquilla,
  type DatosTipoCantidad,
  type DatosVisitantes,
  type VisitanteFormulario,
} from "./esquemas";
import { ResumenCompra } from "@/components/resumen-compra";
import type {
  AccionVenderEntradaTaquilla,
  BoletoConfirmacionTaquillaUI,
} from "./tipos";

type Paso = 1 | 2 | 3 | 4 | 5 | 6;

type Confirmacion = {
  boletos: BoletoConfirmacionTaquillaUI[];
  total: number;
  idTransaccion: string;
};

type GestionTaquillaProps = {
  exposiciones: ExposicionVenta[];
  tiposEntrada: TipoEntrada[];
  accionVender: AccionVenderEntradaTaquilla;
};

const PASOS: { numero: Paso; etiqueta: string }[] = [
  { numero: 1, etiqueta: "Exposición y fecha" },
  { numero: 2, etiqueta: "Tipo y cantidad" },
  { numero: 3, etiqueta: "Visitantes" },
  { numero: 4, etiqueta: "Resumen" },
  { numero: 5, etiqueta: "Pago" },
  { numero: 6, etiqueta: "Comprobante" },
];

const ESTILO_SELECT =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30";

const visitanteVacio = (): VisitanteFormulario => ({ names: "", surnames: "" });

function GestionTaquilla({
  exposiciones,
  tiposEntrada,
  accionVender,
}: GestionTaquillaProps) {
  const [paso, setPaso] = useState<Paso>(1);
  const [exhibitionId, setExhibitionId] = useState<number | null>(null);
  const [visitDate, setVisitDate] = useState("");
  const [ticketTypeId, setTicketTypeId] = useState<number | null>(null);
  const [cantidad, setCantidad] = useState(1);
  const [visitantes, setVisitantes] = useState<VisitanteFormulario[]>([]);
  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null);
  const [errorPago, setErrorPago] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);
  const enviandoRef = useRef(false);

  const exposicionSeleccionada =
    exposiciones.find((exposicion) => exposicion.id === exhibitionId) ?? null;
  const tipoSeleccionado =
    tiposEntrada.find((tipo) => tipo.id === ticketTypeId) ?? null;

  useEffect(() => {
    if (paso > 1) {
      document.getElementById("titulo-paso-taquilla")?.focus();
    }
  }, [paso]);

  function guardarExposicionFecha(datos: DatosExposicionFecha) {
    setExhibitionId(Number(datos.exhibitionId));
    setVisitDate(datos.visitDate);
    setPaso(2);
  }

  function guardarTipoCantidad(datos: DatosTipoCantidad) {
    const nuevaCantidad = Number(datos.cantidad);
    setTicketTypeId(Number(datos.ticketTypeId));
    setCantidad(nuevaCantidad);
    setVisitantes((previos) =>
      Array.from(
        { length: nuevaCantidad },
        (_, indice) => previos[indice] ?? visitanteVacio(),
      ),
    );
    setPaso(3);
  }

  function guardarVisitantes(datos: DatosVisitantes) {
    setVisitantes(datos.visitantes);
    setPaso(4);
  }

  async function pagar(resultadoPagoForzado: "aprobado" | "rechazado") {
    if (!exposicionSeleccionada || !tipoSeleccionado) return;
    if (enviandoRef.current) return;

    enviandoRef.current = true;
    setProcesando(true);
    setErrorPago(null);

    let respuesta;
    try {
      respuesta = await accionVender({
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
        estado: "error" as const,
        motivo:
          "No pudimos procesar la venta. Los datos se conservan; inténtalo de nuevo.",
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
      });
      setErrorPago(null);
      setPaso(6);
      toast.success(
        `Se emitieron ${respuesta.boletos.length} ${
          respuesta.boletos.length === 1 ? "boleto" : "boletos"
        } en taquilla.`,
      );
      return;
    }

    setErrorPago(respuesta.motivo);
    toast.error(respuesta.motivo);
  }

  function reiniciarVenta() {
    setPaso(1);
    setExhibitionId(null);
    setVisitDate("");
    setTicketTypeId(null);
    setCantidad(1);
    setVisitantes([]);
    setConfirmacion(null);
    setErrorPago(null);
    setProcesando(false);
    enviandoRef.current = false;
  }

  const pasoActual = PASOS.find((item) => item.numero === paso)!;
  const etiquetaTipoEntrada = tipoSeleccionado
    ? tipoSeleccionado.discountPercentage > 0
      ? `${tipoSeleccionado.tag} (${tipoSeleccionado.discountPercentage} % de descuento)`
      : tipoSeleccionado.tag
    : "";

  return (
    <div
      className={`grid gap-8 lg:items-start ${
        paso < 6 ? "lg:grid-cols-[minmax(0,1fr)_minmax(17rem,21rem)]" : ""
      }`}
    >
      <div className="flex flex-col gap-6">
        <nav aria-label="Pasos de la venta en taquilla" className="print:hidden">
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
                    ? "Tipo de entrada y cantidad"
                    : paso === 3
                      ? "Datos de los visitantes"
                      : paso === 4
                        ? "Resumen de la venta"
                        : "Pago simulado"}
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
              <PasoTipoCantidad
                tiposEntrada={tiposEntrada}
                valoresIniciales={{
                  ticketTypeId:
                    ticketTypeId !== null ? String(ticketTypeId) : "",
                  cantidad: String(cantidad),
                }}
                onVolver={() => setPaso(1)}
                onSiguiente={guardarTipoCantidad}
              />
            ) : null}

            {paso === 3 ? (
              <PasoVisitantes
                cantidad={cantidad}
                visitantesIniciales={visitantes}
                onVolver={() => setPaso(2)}
                onSiguiente={guardarVisitantes}
              />
            ) : null}

            {paso === 4 && exposicionSeleccionada && tipoSeleccionado ? (
              <PasoResumen
                exposicion={exposicionSeleccionada}
                tipoEntrada={tipoSeleccionado}
                fechaVisita={visitDate}
                visitantes={visitantes}
                onVolver={() => setPaso(3)}
                onSiguiente={() => {
                  setErrorPago(null);
                  setPaso(5);
                }}
              />
            ) : null}

            {paso === 5 && exposicionSeleccionada && tipoSeleccionado ? (
              <PasoPago
                exposicion={exposicionSeleccionada}
                tipoEntrada={tipoSeleccionado}
                fechaVisita={visitDate}
                cantidad={visitantes.length}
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

        {paso === 6 && confirmacion && exposicionSeleccionada && tipoSeleccionado ? (
          <section
            aria-label="Confirmación de venta en taquilla"
            className="flex flex-col gap-5"
          >
            <ComprobanteTaquilla
              boletos={confirmacion.boletos}
              total={confirmacion.total}
              idTransaccion={confirmacion.idTransaccion}
              tituloExposicion={exposicionSeleccionada.title}
              etiquetaTipoEntrada={etiquetaTipoEntrada}
              fechaVisita={visitDate}
              onNuevaVenta={reiniciarVenta}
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
        <CardTitle>Selección de la visita</CardTitle>
        <CardDescription>
          Verifica que la exposición esté vigente para la fecha de visita antes
          de vender la entrada.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {exposiciones.length === 0 ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            No hay exposiciones disponibles para venta en este momento.
          </p>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit(onSiguiente)}
            className="flex flex-col gap-5"
          >
            <FormField
              id="taquilla-exposicion"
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
                  : "Selecciona la exposición que se venderá."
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
                  id="taquilla-fecha"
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
                      : "Elige el día en que visitará la exposición."
                  }
                />
              )}
            />

            <div className="flex justify-end">
              <Button type="submit" size="lg">
                Continuar a tipo de entrada
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

type PasoTipoCantidadProps = {
  tiposEntrada: TipoEntrada[];
  valoresIniciales: DatosTipoCantidad;
  onVolver: () => void;
  onSiguiente: (datos: DatosTipoCantidad) => void;
};

function PasoTipoCantidad({
  tiposEntrada,
  valoresIniciales,
  onVolver,
  onSiguiente,
}: PasoTipoCantidadProps) {
  const esquema = useMemo(
    () => crearEsquemaTipoCantidad(tiposEntrada),
    [tiposEntrada],
  );
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DatosTipoCantidad>({
    resolver: zodResolver(esquema),
    defaultValues: valoresIniciales,
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tipo de entrada y cantidad</CardTitle>
        <CardDescription>
          Elige el tipo de entrada y cuántos visitantes comprarán. Se emitirá un
          boleto por visitante.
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
              id="taquilla-tipo-entrada"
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
              id="taquilla-cantidad"
              label="Cantidad de visitantes"
              error={errors.cantidad?.message}
              required
              description={`Mínimo 1 y máximo ${CANTIDAD_MAXIMA_ENTRADAS} entradas por venta.`}
            >
              {(control) => (
                <Input
                  {...control}
                  {...register("cantidad")}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={CANTIDAD_MAXIMA_ENTRADAS}
                  step={1}
                  className="max-w-32"
                />
              )}
            </FormField>

            <div className="flex flex-wrap justify-between gap-3">
              <Button type="button" variant="outline" size="lg" onClick={onVolver}>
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
          Ingresa nombres y apellidos de las {cantidad}{" "}
          {cantidad === 1 ? "persona" : "personas"}. Cada boleto llevará su
          propio serial y código QR.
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
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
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
                id={`taquilla-visitante-${indice}-nombres`}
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
                id={`taquilla-visitante-${indice}-apellidos`}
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
            <Button type="button" variant="outline" size="lg" onClick={onVolver}>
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

type PasoResumenProps = {
  exposicion: ExposicionVenta;
  tipoEntrada: TipoEntrada;
  fechaVisita: string;
  visitantes: VisitanteFormulario[];
  onVolver: () => void;
  onSiguiente: () => void;
};

function PasoResumen({
  exposicion,
  tipoEntrada,
  fechaVisita,
  visitantes,
  onVolver,
  onSiguiente,
}: PasoResumenProps) {
  const precio = calcularPrecioEntrada(
    exposicion.ticketPrice,
    tipoEntrada.discountPercentage,
  );
  const total = redondearImporte(precio.final * visitantes.length);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Resumen de la venta</CardTitle>
        <CardDescription>
          Revisa el precio unitario, el descuento y el precio final por boleto
          antes de procesar el pago simulado.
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
              {tipoEntrada.discountPercentage > 0
                ? `${tipoEntrada.tag} (${tipoEntrada.discountPercentage} % de descuento)`
                : tipoEntrada.tag}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Visitantes</dt>
            <dd className="font-medium">{visitantes.length}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Precio unitario</dt>
            <dd className="font-medium">{formatearPrecio(precio.unitario)}</dd>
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

        <div className="flex flex-wrap justify-between gap-3">
          <Button type="button" variant="outline" size="lg" onClick={onVolver}>
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Volver
          </Button>
          <Button type="button" size="lg" onClick={onSiguiente}>
            Continuar al pago
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

type PasoPagoProps = {
  exposicion: ExposicionVenta;
  tipoEntrada: TipoEntrada;
  fechaVisita: string;
  cantidad: number;
  procesando: boolean;
  errorPago: string | null;
  onVolver: () => void;
  onPagar: (resultado: "aprobado" | "rechazado") => Promise<void>;
};

function PasoPago({
  exposicion,
  tipoEntrada,
  fechaVisita,
  cantidad,
  procesando,
  errorPago,
  onVolver,
  onPagar,
}: PasoPagoProps) {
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
  const total = redondearImporte(precio.final * cantidad);

  function enviar(evento: FormEvent<HTMLFormElement>) {
    void handleSubmit(async (datos) => {
      await onPagar(datos.resultadoPagoForzado);
    })(evento);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Confirmar pago simulado</CardTitle>
        <CardDescription>
          El pago es simulado: no se piden datos bancarios reales. Si se
          aprueba, se emiten los boletos con su serial y código QR.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={enviar} className="flex flex-col gap-5">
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
                {tipoEntrada.discountPercentage > 0
                  ? `${tipoEntrada.tag} (${tipoEntrada.discountPercentage} % de descuento)`
                  : tipoEntrada.tag}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Boletos a emitir</dt>
              <dd className="font-medium">{cantidad}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Precio final por boleto</dt>
              <dd className="font-medium">{formatearPrecio(precio.final)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Total</dt>
              <dd className="font-medium">{formatearPrecio(total)}</dd>
            </div>
          </dl>

          <Separator />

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
              )}
            />
          </FieldSet>

          <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              No ingreses datos de tarjeta ni información bancaria. Esta venta
              usa una pasarela de pago simulada.
            </span>
          </p>

          {errorPago ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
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
  );
}

export { GestionTaquilla };
