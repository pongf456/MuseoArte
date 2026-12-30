"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  Camera,
  CircleAlert,
  CircleCheck,
  Info,
  LoaderCircle,
  QrCode,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  XCircle,
} from "lucide-react";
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
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { formatearFecha } from "@/lib/portal/formato";
import {
  ETIQUETAS_DIA,
  formatearHora,
  type DiaSemana,
} from "@/modules/guias/domain";
import type {
  BoletoValidadoDTO,
  ComandoValidarBoleto,
} from "@/modules/ventas/application";
import {
  esquemaValidacionManual,
  type DatosValidacionManual,
} from "./esquemas";
import type {
  AccionValidarBoleto,
  ResultadoValidarBoletoUI,
} from "./tipos";

type ModoValidacion = "escanear" | "manual";
type EstadoCamara = "inactivo" | "solicitando" | "escaneando";
type TipoErrorCamara = "permiso_denegado" | "no_disponible" | "ilegible";

type ErrorCamara = {
  tipo: TipoErrorCamara;
  mensaje: string;
};

type ResultadoMostrado =
  | Extract<ResultadoValidarBoletoUI, { estado: "valido" | "invalido" }>
  | { estado: "error"; motivo: string };

type ValidadorBoletoProps = {
  accionValidar: AccionValidarBoleto;
};

const TIEMPO_MAX_ESCANEO_MS = 15_000;

const TITULOS_ERROR_CAMARA: Record<TipoErrorCamara, string> = {
  permiso_denegado: "Permiso de cámara denegado",
  no_disponible: "Cámara no disponible",
  ilegible: "No se pudo leer el código QR",
};

function clasificarErrorCamara(error: unknown): ErrorCamara {
  const nombre =
    error && typeof error === "object" && "name" in error
      ? String((error as { name?: unknown }).name)
      : "";
  if (
    nombre === "NotAllowedError" ||
    nombre === "PermissionDeniedError" ||
    nombre === "SecurityError"
  ) {
    return {
      tipo: "permiso_denegado",
      mensaje:
        "El navegador denegó el acceso a la cámara. Habilítalo en los permisos del sitio o usa la validación manual.",
    };
  }
  return {
    tipo: "no_disponible",
    mensaje:
      "No encontramos una cámara disponible o el navegador no permite escanear. Reintenta o usa la validación manual.",
  };
}

function etiquetaTipoEntrada(tipo: BoletoValidadoDTO["ticketType"]): string {
  return tipo.discountPercentage > 0
    ? `${tipo.tag} (${tipo.discountPercentage} % de descuento)`
    : tipo.tag;
}

function ValidadorBoleto({ accionValidar }: ValidadorBoletoProps) {
  const [modo, setModo] = useState<ModoValidacion>("escanear");
  const [estadoCamara, setEstadoCamara] = useState<EstadoCamara>("inactivo");
  const [errorCamara, setErrorCamara] = useState<ErrorCamara | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoMostrado | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);
  const temporizadorRef = useRef<number | null>(null);
  const escaneoActivoRef = useRef(false);
  const enviandoRef = useRef(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DatosValidacionManual>({
    resolver: zodResolver(esquemaValidacionManual),
    defaultValues: { boletoId: "", names: "", surnames: "" },
  });

  const activoCamara =
    estadoCamara === "solicitando" || estadoCamara === "escaneando";

  useEffect(() => {
    return () => {
      escaneoActivoRef.current = false;
      if (temporizadorRef.current !== null) {
        window.clearTimeout(temporizadorRef.current);
        temporizadorRef.current = null;
      }
      controlsRef.current?.stop();
      controlsRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (resultado) {
      document.getElementById("resultado-validacion")?.focus();
    }
  }, [resultado]);

  function limpiarTemporizador() {
    if (temporizadorRef.current !== null) {
      window.clearTimeout(temporizadorRef.current);
      temporizadorRef.current = null;
    }
  }

  function detenerEscaneo() {
    escaneoActivoRef.current = false;
    limpiarTemporizador();
    controlsRef.current?.stop();
    controlsRef.current = null;
    setEstadoCamara("inactivo");
  }

  function cambiarModo(valor: string) {
    if (valor !== "escanear" && valor !== "manual") return;
    detenerEscaneo();
    setErrorCamara(null);
    setResultado(null);
    setModo(valor);
  }

  async function ejecutarValidacion(comando: ComandoValidarBoleto) {
    if (enviandoRef.current) return;
    enviandoRef.current = true;
    setProcesando(true);
    setResultado(null);
    setErrorCamara(null);

    try {
      const respuesta = await accionValidar(comando);
      if (respuesta.estado === "valido") {
        setResultado(respuesta);
        toast.success("Boleto válido");
      } else if (respuesta.estado === "invalido") {
        setResultado(respuesta);
        toast.error(respuesta.mensaje);
      } else {
        setResultado({ estado: "error", motivo: respuesta.motivo });
        toast.error(respuesta.motivo);
      }
    } catch {
      const motivo =
        "No pudimos validar el boleto en este momento. Inténtalo de nuevo.";
      setResultado({ estado: "error", motivo });
      toast.error(motivo);
    } finally {
      enviandoRef.current = false;
      setProcesando(false);
    }
  }

  async function iniciarEscaneo() {
    if (procesando || activoCamara) return;
    setResultado(null);
    setErrorCamara(null);
    setEstadoCamara("solicitando");

    if (
      typeof navigator === "undefined" ||
      typeof navigator.mediaDevices?.getUserMedia !== "function"
    ) {
      setErrorCamara({
        tipo: "no_disponible",
        mensaje:
          "Este dispositivo o navegador no tiene una cámara disponible para escanear. Usa la validación manual.",
      });
      setEstadoCamara("inactivo");
      return;
    }

    const video = videoRef.current;
    if (!video) {
      setErrorCamara({
        tipo: "no_disponible",
        mensaje:
          "No se pudo preparar la vista de la cámara. Usa la validación manual.",
      });
      setEstadoCamara("inactivo");
      return;
    }

    escaneoActivoRef.current = true;

    try {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (!escaneoActivoRef.current) return;

      const lector = new BrowserQRCodeReader();
      const controls = await lector.decodeFromConstraints(
        { video: { facingMode: { ideal: "environment" } } },
        video,
        (result, error, controlActual) => {
          if (result) {
            escaneoActivoRef.current = false;
            limpiarTemporizador();
            controlActual.stop();
            controlsRef.current = null;
            setEstadoCamara("inactivo");
            void ejecutarValidacion({
              modo: "serial",
              serial: result.getText().trim(),
            });
            return;
          }
          if (error) return;
        },
      );

      if (!escaneoActivoRef.current) {
        controls.stop();
        return;
      }

      controlsRef.current = controls;
      setEstadoCamara("escaneando");
      temporizadorRef.current = window.setTimeout(() => {
        if (!escaneoActivoRef.current) return;
        escaneoActivoRef.current = false;
        controlsRef.current?.stop();
        controlsRef.current = null;
        temporizadorRef.current = null;
        setEstadoCamara("inactivo");
        setErrorCamara({
          tipo: "ilegible",
          mensaje:
            "Acerca el código QR, mejora la iluminación e inténtalo de nuevo. También puedes usar la validación manual.",
        });
      }, TIEMPO_MAX_ESCANEO_MS);
    } catch (error) {
      const estabaActivo = escaneoActivoRef.current;
      escaneoActivoRef.current = false;
      limpiarTemporizador();
      controlsRef.current?.stop();
      controlsRef.current = null;
      if (estabaActivo) {
        setEstadoCamara("inactivo");
        setErrorCamara(clasificarErrorCamara(error));
      }
    }
  }

  function procesarManual(datos: DatosValidacionManual) {
    void ejecutarValidacion({
      modo: "datos",
      boletoId: Number(datos.boletoId),
      names: datos.names,
      surnames: datos.surnames,
    });
  }

  function enviarManual(evento: FormEvent<HTMLFormElement>) {
    void handleSubmit(procesarManual)(evento);
  }

  function reiniciar() {
    detenerEscaneo();
    setResultado(null);
    setErrorCamara(null);
    reset({ boletoId: "", names: "", surnames: "" });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,25rem)] lg:items-start">
      <Card>
        <CardHeader>
          <CardTitle>Validar un boleto</CardTitle>
          <CardDescription>
            Escanea el código QR del boleto o ingresa el ID y los datos del
            visitante. La validación solo verifica autenticidad y coincidencia;
            no modifica el boleto.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <FieldSet>
            <FieldLegend variant="label">¿Cómo quieres validar?</FieldLegend>
            <RadioGroup
              name="modoValidacion"
              value={modo}
              onValueChange={cambiarModo}
              disabled={procesando}
              className="gap-3 sm:grid-cols-2"
            >
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
                <RadioGroupItem value="escanear" className="mt-0.5" />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">
                    Escanear código QR
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Usa la cámara para leer el serial firmado.
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
                <RadioGroupItem value="manual" className="mt-0.5" />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">
                    Validación manual
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Ingresa ID, nombres y apellidos.
                  </span>
                </span>
              </label>
            </RadioGroup>
          </FieldSet>

          {modo === "escanear" ? (
            <div className="flex flex-col gap-4">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl border bg-foreground/90 sm:aspect-video">
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  aria-label="Vista de la cámara para escanear el código QR"
                  className={cn(
                    "size-full object-cover transition-opacity",
                    activoCamara ? "opacity-100" : "opacity-0",
                  )}
                />
                {!activoCamara && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted/90 p-6 text-center">
                    <QrCode
                      aria-hidden="true"
                      className="size-10 text-primary"
                    />
                    <p className="text-sm font-medium text-foreground">
                      Cámara apagada
                    </p>
                    <p className="max-w-sm text-sm leading-6 text-muted-foreground">
                      Activa la cámara y coloca el código QR del boleto dentro
                      del marco. La lectura se detiene al obtener un resultado.
                    </p>
                  </div>
                )}
                {activoCamara && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    <div className="relative size-48 max-w-[70%] rounded-lg border-2 border-background/90 shadow-[0_0_0_9999px_color-mix(in_oklch,var(--foreground)_55%,transparent)] sm:size-56">
                      <span className="absolute -top-px -left-px size-6 rounded-tl-lg border-t-4 border-l-4 border-accent" />
                      <span className="absolute -top-px -right-px size-6 rounded-tr-lg border-t-4 border-r-4 border-accent" />
                      <span className="absolute -bottom-px -left-px size-6 rounded-bl-lg border-b-4 border-l-4 border-accent" />
                      <span className="absolute -right-px -bottom-px size-6 rounded-br-lg border-r-4 border-b-4 border-accent" />
                    </div>
                  </div>
                )}
                {estadoCamara === "solicitando" && (
                  <div
                    role="status"
                    className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-foreground/70 p-6 text-center text-background"
                  >
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-6 animate-spin motion-reduce:animate-none"
                    />
                    <span className="text-sm font-medium">
                      Solicitando permiso de cámara…
                    </span>
                  </div>
                )}
              </div>

              {estadoCamara === "escaneando" && (
                <p
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground"
                >
                  <ScanLine
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-primary"
                  />
                  <span>
                    Apuntando al código QR… mantén el boleto estable dentro del
                    marco.
                  </span>
                </p>
              )}

              {errorCamara && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  <CircleAlert
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <div className="flex flex-col gap-0.5">
                    <p className="font-medium">
                      {TITULOS_ERROR_CAMARA[errorCamara.tipo]}
                    </p>
                    <p>{errorCamara.mensaje}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {activoCamara ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={detenerEscaneo}
                  >
                    Detener cámara
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={() => void iniciarEscaneo()}
                    disabled={procesando}
                  >
                    <Camera data-icon="inline-start" aria-hidden="true" />
                    {errorCamara ? "Reintentar escaneo" : "Activar cámara"}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  disabled={procesando}
                  onClick={() => cambiarModo("manual")}
                >
                  Usar validación manual
                </Button>
              </div>
            </div>
          ) : (
            <form
              noValidate
              onSubmit={enviarManual}
              className="flex flex-col gap-5"
              aria-busy={procesando}
            >
              <FormField
                id="validar-boleto-id"
                label="ID del boleto"
                description="Número entero positivo que aparece en el boleto."
                error={errors.boletoId?.message}
                required
                disabled={procesando}
              >
                {(control) => (
                  <Input
                    {...control}
                    {...register("boletoId")}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="Ej.: 12"
                  />
                )}
              </FormField>

              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  id="validar-boleto-nombres"
                  label="Nombres del visitante"
                  error={errors.names?.message}
                  required
                  disabled={procesando}
                >
                  {(control) => (
                    <Input
                      {...control}
                      {...register("names")}
                      type="text"
                      autoComplete="off"
                    />
                  )}
                </FormField>

                <FormField
                  id="validar-boleto-apellidos"
                  label="Apellidos del visitante"
                  error={errors.surnames?.message}
                  required
                  disabled={procesando}
                >
                  {(control) => (
                    <Input
                      {...control}
                      {...register("surnames")}
                      type="text"
                      autoComplete="off"
                    />
                  )}
                </FormField>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex max-w-md items-start gap-2 text-sm text-muted-foreground">
                  <Info
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-primary"
                  />
                  <span>
                    La comparación de nombres ignora mayúsculas y espacios
                    sobrantes.
                  </span>
                </p>
                <Button type="submit" size="lg" disabled={procesando}>
                  {procesando ? (
                    <LoaderCircle
                      data-icon="inline-start"
                      aria-hidden="true"
                      className="animate-spin motion-reduce:animate-none"
                    />
                  ) : (
                    <ShieldCheck
                      data-icon="inline-start"
                      aria-hidden="true"
                    />
                  )}
                  {procesando ? "Validando…" : "Validar boleto"}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Resultado</CardTitle>
          <CardDescription>
            Aquí verás si el boleto es válido y sus datos principales.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {procesando ? (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-3 text-sm text-muted-foreground"
            >
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
              <span>Validando boleto…</span>
            </div>
          ) : resultado ? (
            <ResultadoValidacion
              resultado={resultado}
              onReiniciar={reiniciar}
            />
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-8 text-center">
              <ScanLine
                aria-hidden="true"
                className="size-8 text-muted-foreground"
              />
              <p className="text-sm font-medium">Esperando validación</p>
              <p className="max-w-xs text-sm leading-6 text-muted-foreground">
                Escanea un código QR o completa la validación manual para
                consultar el resultado.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ResultadoValidacion({
  resultado,
  onReiniciar,
}: {
  resultado: ResultadoMostrado;
  onReiniciar: () => void;
}) {
  if (resultado.estado === "error") {
    return (
      <div className="flex flex-col gap-4">
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-4"
        >
          <div className="flex items-center gap-2">
            <CircleAlert
              aria-hidden="true"
              className="size-5 text-destructive"
            />
            <h2
              id="resultado-validacion"
              tabIndex={-1}
              className="font-heading text-2xl font-semibold outline-none"
            >
              No se pudo validar
            </h2>
          </div>
          <p className="text-sm leading-6 text-muted-foreground">
            {resultado.motivo}
          </p>
        </div>
        <Button type="button" variant="outline" onClick={onReiniciar}>
          <RotateCcw data-icon="inline-start" aria-hidden="true" />
          Intentar de nuevo
        </Button>
      </div>
    );
  }

  if (resultado.estado === "invalido") {
    return (
      <div className="flex flex-col gap-4">
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-4"
        >
          <div className="flex items-center gap-2">
            <XCircle
              aria-hidden="true"
              className="size-5 text-destructive"
            />
            <h2
              id="resultado-validacion"
              tabIndex={-1}
              className="font-heading text-2xl font-semibold outline-none"
            >
              {resultado.mensaje}
            </h2>
          </div>
          <p className="text-sm leading-6 text-muted-foreground">
            El boleto no pudo validarse. Verifica el código QR o los datos
            ingresados e inténtalo de nuevo.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={onReiniciar}>
          <RotateCcw data-icon="inline-start" aria-hidden="true" />
          Validar otro boleto
        </Button>
      </div>
    );
  }

  const { boleto } = resultado;
  const diaTour = boleto.tour
    ? (ETIQUETAS_DIA[boleto.tour.horario.day as DiaSemana] ??
      "Día no disponible")
    : null;

  return (
    <div className="flex flex-col gap-4">
      <div
        role="status"
        className="flex flex-col gap-3 rounded-xl border border-success/30 bg-success/5 p-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <CircleCheck aria-hidden="true" className="size-5 text-success" />
          <h2
            id="resultado-validacion"
            tabIndex={-1}
            className="font-heading text-2xl font-semibold outline-none"
          >
            Boleto válido
          </h2>
          {boleto.tour && <Badge variant="secondary">Visita guiada</Badge>}
        </div>
        <p className="text-sm leading-6 text-muted-foreground">
          El boleto es auténtico y coincide con los datos registrados.
        </p>

        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground">Visitante</dt>
            <dd className="font-medium">
              {boleto.names} {boleto.surnames}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Exposición</dt>
            <dd className="font-medium">{boleto.exhibition.title}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Fecha de visita</dt>
            <dd className="font-medium">
              {formatearFecha(boleto.visitDate)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Tipo de entrada</dt>
            <dd className="font-medium">
              {etiquetaTipoEntrada(boleto.ticketType)}
            </dd>
          </div>
          {boleto.serial && (
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">Serial verificado</dt>
              <dd>
                <code className="block break-all rounded-md bg-muted px-2 py-1 font-mono text-xs">
                  {boleto.serial}
                </code>
              </dd>
            </div>
          )}
        </dl>
      </div>

      {boleto.tour && (
        <>
          <Separator />
          <section className="flex flex-col gap-2">
            <h3 className="font-heading text-lg font-semibold">
              Visita guiada
            </h3>
            <dl className="grid gap-3 rounded-lg bg-muted/50 p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Guía</dt>
                <dd className="font-medium">
                  {boleto.tour.guia.names} {boleto.tour.guia.surnames}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Día y horario</dt>
                <dd className="font-medium">
                  {diaTour} · {formatearHora(boleto.tour.horario.startTime)} –{" "}
                  {formatearHora(boleto.tour.horario.endTime)}
                </dd>
              </div>
            </dl>
          </section>
        </>
      )}

      <Button type="button" variant="outline" onClick={onReiniciar}>
        <RotateCcw data-icon="inline-start" aria-hidden="true" />
        Validar otro boleto
      </Button>
    </div>
  );
}

export { ValidadorBoleto };
