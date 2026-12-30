"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { CircleAlert, CircleCheck, Search } from "lucide-react";
import { DetalleBoleto } from "@/components/detalle-boleto";
import { FormField } from "@/components/form-field";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { formatearPrecio } from "@/lib/portal/formato";
import { INFORMACION_MUSEO } from "@/lib/portal/informacion-museo";
import {
  LONGITUD_MAXIMA_NOMBRE,
  MENSAJE_ERROR_CANCELACION,
  evaluarCancelacionVisitaGuiada,
  fechaHoyMuseo,
} from "@/modules/ventas/domain";
import type {
  AccionCancelarReserva,
  AccionConsultarBoleto,
  BoletoDetalleConsultaUI,
  CredencialesCancelacionUI,
  ModoConsultaBoletoUI,
  RespuestaCancelacionReservaUI,
} from "./tipos";

type ErroresConsulta = {
  boletoId?: string;
  names?: string;
  surnames?: string;
  serial?: string;
};

type CancelacionExitosaUI = Extract<
  RespuestaCancelacionReservaUI,
  { estado: "cancelada" }
>;

const PATRON_ID = /^[1-9]\d*$/;
const PATRON_SERIAL = /^MA-[1-9]\d*-[A-Za-z0-9_-]+$/;

type ConsultaBoletoProps = {
  accionConsultar: AccionConsultarBoleto;
  accionCancelar?: AccionCancelarReserva;
};

function ConsultaBoleto({
  accionConsultar,
  accionCancelar,
}: ConsultaBoletoProps) {
  const [modo, setModo] = useState<ModoConsultaBoletoUI>("datos");
  const [boletoId, setBoletoId] = useState("");
  const [names, setNames] = useState("");
  const [surnames, setSurnames] = useState("");
  const [serial, setSerial] = useState("");
  const [errores, setErrores] = useState<ErroresConsulta>({});
  const [consultando, setConsultando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [resultado, setResultado] = useState<BoletoDetalleConsultaUI | null>(
    null,
  );
  const [consultaRealizada, setConsultaRealizada] =
    useState<CredencialesCancelacionUI | null>(null);
  const [confirmandoCancelacion, setConfirmandoCancelacion] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [errorCancelacion, setErrorCancelacion] = useState<string | null>(null);
  const [cancelacionExitosa, setCancelacionExitosa] =
    useState<CancelacionExitosaUI | null>(null);
  const enviandoRef = useRef(false);
  const cancelandoRef = useRef(false);

  useEffect(() => {
    if (resultado) {
      document.getElementById("resultado-consulta-boleto")?.focus();
    }
  }, [resultado]);

  useEffect(() => {
    if (cancelacionExitosa) {
      document.getElementById("resultado-cancelacion-reserva")?.focus();
    }
  }, [cancelacionExitosa]);

  function cambiarModo(valor: string) {
    if (valor !== "datos" && valor !== "serial") return;
    setModo(valor);
    setErrores({});
    setErrorGeneral(null);
  }

  function validar(): boolean {
    const nuevos: ErroresConsulta = {};
    if (modo === "datos") {
      const idTexto = boletoId.trim();
      if (!PATRON_ID.test(idTexto) || !Number.isSafeInteger(Number(idTexto))) {
        nuevos.boletoId =
          "Ingresa un ID de boleto válido (número entero positivo).";
      }
      const nombres = names.trim();
      if (nombres.length === 0) {
        nuevos.names = "Ingresa los nombres del visitante.";
      } else if (nombres.length > LONGITUD_MAXIMA_NOMBRE) {
        nuevos.names = `Los nombres no pueden superar los ${LONGITUD_MAXIMA_NOMBRE} caracteres.`;
      }
      const apellidos = surnames.trim();
      if (apellidos.length === 0) {
        nuevos.surnames = "Ingresa los apellidos del visitante.";
      } else if (apellidos.length > LONGITUD_MAXIMA_NOMBRE) {
        nuevos.surnames = `Los apellidos no pueden superar los ${LONGITUD_MAXIMA_NOMBRE} caracteres.`;
      }
    } else {
      const valor = serial.trim();
      if (valor.length === 0) {
        nuevos.serial = "Ingresa o pega el serial del boleto.";
      } else if (!PATRON_SERIAL.test(valor)) {
        nuevos.serial =
          "El serial no tiene un formato válido. Pega el contenido completo del código QR.";
      }
    }
    setErrores(nuevos);
    return Object.keys(nuevos).length === 0;
  }

  async function onSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (consultando || enviandoRef.current) return;
    setErrorGeneral(null);
    if (!validar()) return;

    enviandoRef.current = true;
    setConsultando(true);
    setResultado(null);
    setConsultaRealizada(null);
    setConfirmandoCancelacion(false);
    setErrorCancelacion(null);
    setCancelacionExitosa(null);

    const comando: CredencialesCancelacionUI =
      modo === "datos"
        ? {
            modo: "datos",
            boletoId: Number(boletoId.trim()),
            names: names.trim(),
            surnames: surnames.trim(),
          }
        : { modo: "serial", serial: serial.trim() };

    try {
      const respuesta = await accionConsultar(comando);

      if (respuesta.estado === "encontrado") {
        setResultado(respuesta.boleto);
        setConsultaRealizada(comando);
      } else {
        setErrorGeneral(respuesta.motivo);
      }
    } catch {
      setErrorGeneral(
        "No pudimos consultar el boleto en este momento. Inténtalo de nuevo.",
      );
    } finally {
      enviandoRef.current = false;
      setConsultando(false);
    }
  }

  async function cancelarReserva() {
    if (
      cancelando ||
      cancelandoRef.current ||
      !accionCancelar ||
      !consultaRealizada ||
      !resultado
    ) {
      return;
    }

    cancelandoRef.current = true;
    setCancelando(true);
    setErrorCancelacion(null);

    try {
      const respuesta = await accionCancelar(consultaRealizada);
      if (respuesta.estado === "cancelada") {
        setCancelacionExitosa({
          estado: "cancelada",
          boletoId: respuesta.boletoId,
          reembolso: respuesta.reembolso,
        });
        setResultado(null);
        setConsultaRealizada(null);
        setConfirmandoCancelacion(false);
      } else {
        setErrorCancelacion(respuesta.motivo);
      }
    } catch {
      setErrorCancelacion(MENSAJE_ERROR_CANCELACION);
    } finally {
      cancelandoRef.current = false;
      setCancelando(false);
    }
  }

  function reiniciar() {
    setResultado(null);
    setErrorGeneral(null);
    setErrores({});
    setBoletoId("");
    setNames("");
    setSurnames("");
    setSerial("");
    setConsultaRealizada(null);
    setConfirmandoCancelacion(false);
    setErrorCancelacion(null);
    setCancelacionExitosa(null);
  }

  if (cancelacionExitosa) {
    return (
      <div className="flex flex-col gap-5">
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-success/30 bg-success/5 p-4"
        >
          <div className="flex items-center gap-2">
            <CircleCheck aria-hidden="true" className="size-5 text-success" />
            <h2
              id="resultado-cancelacion-reserva"
              tabIndex={-1}
              className="font-heading text-2xl font-semibold outline-none"
            >
              Reserva cancelada
            </h2>
          </div>
          <p className="text-sm leading-6 text-muted-foreground">
            La reserva de visita guiada #{cancelacionExitosa.boletoId} fue
            eliminada y el cupo de la visita quedó liberado. Ya no figura como
            una reserva activa.
          </p>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Reembolso simulado</dt>
              <dd className="font-medium">
                {formatearPrecio(cancelacionExitosa.reembolso.monto)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Transacción simulada</dt>
              <dd className="break-all font-mono text-xs">
                {cancelacionExitosa.reembolso.idTransaccion}
              </dd>
            </div>
          </dl>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={reiniciar}>
            Consultar otro boleto
          </Button>
          <Link
            href={INFORMACION_MUSEO.enlaces.inicio}
            className={buttonVariants({ variant: "ghost" })}
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  if (resultado) {
    const evaluacionCancelacion = evaluarCancelacionVisitaGuiada(
      { tourId: resultado.tourId, visitDate: resultado.visitDate },
      fechaHoyMuseo(),
    );
    const puedeCancelar =
      Boolean(accionCancelar) && evaluacionCancelacion.cancelable;

    return (
      <div className="flex flex-col gap-5">
        <div
          role="status"
          className="flex flex-col gap-2 rounded-xl border border-success/30 bg-success/5 p-4"
        >
          <div className="flex items-center gap-2">
            <CircleCheck aria-hidden="true" className="size-5 text-success" />
            <h2
              id="resultado-consulta-boleto"
              tabIndex={-1}
              className="font-heading text-2xl font-semibold outline-none"
            >
              Boleto encontrado
            </h2>
          </div>
          <p className="text-sm leading-6 text-muted-foreground">
            Estos son los datos registrados para tu boleto. Puedes imprimirlo o
            guardar su código QR para presentarlo en el museo.
          </p>
        </div>

        {errorCancelacion && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{errorCancelacion}</span>
          </div>
        )}

        <DetalleBoleto boleto={resultado}>
          {puedeCancelar && (
            <Button
              type="button"
              variant="destructive"
              disabled={cancelando}
              onClick={() => {
                setConfirmandoCancelacion(true);
                setErrorCancelacion(null);
              }}
            >
              Cancelar reserva
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={cancelando}
            onClick={reiniciar}
          >
            Consultar otro boleto
          </Button>
          <Link
            href={INFORMACION_MUSEO.enlaces.inicio}
            className={buttonVariants({ variant: "ghost" })}
          >
            Volver al inicio
          </Link>
        </DetalleBoleto>

        {accionCancelar && !evaluacionCancelacion.cancelable && (
          <p className="text-sm leading-6 text-muted-foreground">
            {evaluacionCancelacion.mensaje}
          </p>
        )}

        {puedeCancelar && confirmandoCancelacion && (
          <section
            aria-labelledby="confirmar-cancelacion-reserva"
            className="flex flex-col gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 print:hidden"
          >
            <h3
              id="confirmar-cancelacion-reserva"
              className="font-heading text-xl font-semibold"
            >
              ¿Cancelar esta reserva de visita guiada?
            </h3>
            <p className="text-sm leading-6 text-muted-foreground">
              Se eliminará la reserva #{resultado.id}, se liberará el cupo de la
              visita guiada y se solicitará un reembolso simulado de{" "}
              {formatearPrecio(resultado.finalPrice)}. Esta acción no se puede
              deshacer.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="destructive"
                disabled={cancelando}
                onClick={cancelarReserva}
              >
                {cancelando ? "Cancelando…" : "Confirmar cancelación"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={cancelando}
                autoFocus
                onClick={() => setConfirmandoCancelacion(false)}
              >
                Mantener reserva
              </Button>
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <Card className="print:hidden">
      <CardHeader>
        <CardTitle>Consulta tu boleto</CardTitle>
        <CardDescription>
          Consulta con el ID del boleto y los datos del visitante, o pega el
          serial firmado que aparece en el código QR.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
          {errorGeneral && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              <CircleAlert
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <span>{errorGeneral}</span>
            </div>
          )}

          <FieldSet>
            <FieldLegend variant="label">¿Cómo quieres consultar?</FieldLegend>
            <RadioGroup
              name="modoConsulta"
              value={modo}
              onValueChange={cambiarModo}
              disabled={consultando}
              className="gap-3 sm:grid-cols-2"
            >
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
                <RadioGroupItem value="datos" className="mt-0.5" />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">
                    Con ID y datos del visitante
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Usa el número de boleto, nombres y apellidos.
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
                <RadioGroupItem value="serial" className="mt-0.5" />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">
                    Con serial del código QR
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Pega el texto que contiene el código QR del boleto.
                  </span>
                </span>
              </label>
            </RadioGroup>
          </FieldSet>

          {modo === "datos" ? (
            <>
              <FormField
                id="consulta-boleto-id"
                label="ID del boleto"
                description="Número entero positivo que aparece en el boleto."
                error={errores.boletoId}
                required
                disabled={consultando}
              >
                {(control) => (
                  <Input
                    {...control}
                    name="boletoId"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={boletoId}
                    onChange={(evento) => {
                      setBoletoId(evento.target.value);
                      setErrores((previos) => ({
                        ...previos,
                        boletoId: undefined,
                      }));
                    }}
                    placeholder="Ej.: 12"
                  />
                )}
              </FormField>

              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  id="consulta-boleto-nombres"
                  label="Nombres del visitante"
                  error={errores.names}
                  required
                  disabled={consultando}
                >
                  {(control) => (
                    <Input
                      {...control}
                      name="names"
                      type="text"
                      autoComplete="off"
                      value={names}
                      onChange={(evento) => {
                        setNames(evento.target.value);
                        setErrores((previos) => ({
                          ...previos,
                          names: undefined,
                        }));
                      }}
                    />
                  )}
                </FormField>

                <FormField
                  id="consulta-boleto-apellidos"
                  label="Apellidos del visitante"
                  error={errores.surnames}
                  required
                  disabled={consultando}
                >
                  {(control) => (
                    <Input
                      {...control}
                      name="surnames"
                      type="text"
                      autoComplete="off"
                      value={surnames}
                      onChange={(evento) => {
                        setSurnames(evento.target.value);
                        setErrores((previos) => ({
                          ...previos,
                          surnames: undefined,
                        }));
                      }}
                    />
                  )}
                </FormField>
              </div>
            </>
          ) : (
            <FormField
              id="consulta-boleto-serial"
              label="Serial del boleto"
              description="Pega el contenido del código QR. Empieza por MA- y distingue mayúsculas y minúsculas."
              error={errores.serial}
              required
              disabled={consultando}
            >
              {(control) => (
                <Input
                  {...control}
                  name="serial"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={serial}
                  onChange={(evento) => {
                    setSerial(evento.target.value);
                    setErrores((previos) => ({
                      ...previos,
                      serial: undefined,
                    }));
                  }}
                  placeholder="MA-…"
                />
              )}
            </FormField>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Button type="submit" size="lg" disabled={consultando}>
              <Search data-icon="inline-start" aria-hidden="true" />
              {consultando ? "Consultando…" : "Consultar boleto"}
            </Button>
            <p className="text-xs leading-5 text-muted-foreground">
              Si los datos no coinciden con ningún boleto, mostraremos un
              mensaje genérico.
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export { ConsultaBoleto };
