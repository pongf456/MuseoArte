import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  BoletoReservaConfirmacionUI,
  RespuestaReservaUI,
  RespuestaToursUI,
  TourDisponibleUI,
} from "./tipos";
import { AsistenteReservaVisitas } from "./asistente-reserva-visitas";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const exposiciones = [
  {
    id: 3,
    title: "Luz y materia",
    type: "temporary" as const,
    startDate: "2026-03-15",
    endDate: "2026-06-30",
    ticketPrice: 25000,
  },
  {
    id: 4,
    title: "Colección permanente",
    type: "permanent" as const,
    startDate: null,
    endDate: null,
    ticketPrice: 0,
  },
];

const tiposEntrada = [
  { id: 1, tag: "General", discountPercentage: 0 },
  { id: 2, tag: "Estudiante", discountPercentage: 20 },
];

const idiomas = [
  { id: 1, tag: "es" },
  { id: 2, tag: "en" },
];

const tours: TourDisponibleUI[] = [
  {
    id: 20,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
    maxCapacity: 10,
    cupoOcupado: 7,
    cupoRestante: 3,
  },
  {
    id: 21,
    guia: { id: 5, names: "Mateo", surnames: "Ruiz" },
    horario: { id: 8, day: 2, startTime: "14:00", endTime: "15:30" },
    maxCapacity: 5,
    cupoOcupado: 1,
    cupoRestante: 4,
  },
];

const boletos: BoletoReservaConfirmacionUI[] = [
  {
    id: 10,
    serial: "MA-10-firma-ana",
    names: "Ana",
    surnames: "Pérez",
    visitDate: "2026-04-14",
    unitPrice: 25000,
    finalPrice: 20000,
    qrDataUrl: "data:image/png;base64,QRANA",
  },
  {
    id: 11,
    serial: "MA-11-firma-luis",
    names: "Luis",
    surnames: "Gómez",
    visitDate: "2026-04-14",
    unitPrice: 25000,
    finalPrice: 20000,
    qrDataUrl: "data:image/png;base64,QRLUIS",
  },
];

const respuestaConfirmada: RespuestaReservaUI = {
  estado: "confirmada",
  boletos,
  total: 40000,
  idTransaccion: "sim-res-1",
  tour: {
    id: 20,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
    idioma: { id: 1, tag: "es" },
  },
};

function renderAsistente(opciones?: {
  accionConsultarTours?: (consulta: {
    visitDate: string;
    languageId: number;
  }) => Promise<RespuestaToursUI>;
  accionReservar?: () => Promise<RespuestaReservaUI>;
  exposiciones?: typeof exposiciones;
}) {
  const accionConsultarTours =
    opciones?.accionConsultarTours ??
    vi.fn(async () => ({ estado: "ok" as const, tours }));
  const accionReservar =
    opciones?.accionReservar ??
    vi.fn(async () => respuestaConfirmada);

  render(
    <AsistenteReservaVisitas
      exposiciones={opciones?.exposiciones ?? exposiciones}
      tiposEntrada={tiposEntrada}
      idiomas={idiomas}
      accionConsultarTours={accionConsultarTours}
      accionReservar={accionReservar}
    />,
  );

  return { accionConsultarTours, accionReservar };
}

function completarPaso1() {
  fireEvent.change(screen.getByLabelText(/^Exposición/), {
    target: { value: "3" },
  });
  fireEvent.change(screen.getByLabelText(/^Fecha de visita/), {
    target: { value: "2026-04-14" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: /Continuar a idioma y tour/ }),
  );
}

async function completarPaso2(nombreTour = /Sofía Vargas/) {
  fireEvent.change(screen.getByLabelText(/^Idioma/), {
    target: { value: "1" },
  });
  const radio = await screen.findByRole("radio", { name: nombreTour });
  fireEvent.click(radio);
  fireEvent.click(
    screen.getByRole("button", { name: /Continuar a entradas y visitantes/ }),
  );
}

function completarPaso3(cantidad = "2") {
  fireEvent.change(screen.getByLabelText(/^Tipo de entrada/), {
    target: { value: "2" },
  });
  fireEvent.change(screen.getByLabelText(/^Cantidad de visitantes/), {
    target: { value: cantidad },
  });
  const cantidadNumero = Number(cantidad);
  for (let indice = 0; indice < cantidadNumero; indice++) {
    const grupo = screen.getByRole("group", { name: `Visitante ${indice + 1}` });
    fireEvent.change(within(grupo).getByLabelText(/^Nombres/), {
      target: { value: indice === 0 ? "Ana" : "Luis" },
    });
    fireEvent.change(within(grupo).getByLabelText(/^Apellidos/), {
      target: { value: indice === 0 ? "Pérez" : "Gómez" },
    });
  }
  fireEvent.click(screen.getByRole("button", { name: /Continuar al pago/ }));
}

async function llegarAlPago() {
  completarPaso1();
  await completarPaso2();
  completarPaso3();
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AsistenteReservaVisitas", () => {
  it("valida el paso 1 y bloquea fechas fuera del rango de una exposición temporal", () => {
    renderAsistente();

    expect(
      screen.getByRole("heading", { level: 2, name: "Elige exposición y fecha" }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Continuar a idioma y tour/ }),
    );
    expect(screen.getByText("Selecciona una exposición disponible.")).toBeTruthy();
    expect(screen.getByText("Selecciona una fecha de visita válida.")).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/^Exposición/), {
      target: { value: "3" },
    });
    fireEvent.change(screen.getByLabelText(/^Fecha de visita/), {
      target: { value: "2026-07-01" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Continuar a idioma y tour/ }),
    );

    expect(
      screen.getByText(
        /solo está disponible entre 15 de marzo de 2026 y 30 de junio de 2026/,
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 2, name: "Elige exposición y fecha" }),
    ).toBeTruthy();
  });

  it("consulta y muestra tours con guía, día, horario y cupo disponible", async () => {
    const { accionConsultarTours } = renderAsistente();
    completarPaso1();

    expect(
      screen.getByRole("heading", { level: 2, name: "Elige idioma y tour" }),
    ).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Idioma/), {
      target: { value: "1" },
    });

    const radioSofia = await screen.findByRole("radio", {
      name: /Sofía Vargas/,
    });
    expect(accionConsultarTours).toHaveBeenCalledWith({
      visitDate: "2026-04-14",
      languageId: 1,
    });
    expect(screen.getByText("3 cupos disponibles")).toBeTruthy();
    expect(screen.getByText("4 cupos disponibles")).toBeTruthy();
    expect(screen.getAllByText(/09:00 – 11:00/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Mateo Ruiz/).length).toBeGreaterThan(0);

    fireEvent.click(radioSofia);
    fireEvent.click(
      screen.getByRole("button", { name: /Continuar a entradas y visitantes/ }),
    );

    expect(
      screen.getByRole("heading", { level: 2, name: "Entradas y visitantes" }),
    ).toBeTruthy();
  });

  it("muestra estado vacío de tours con alternativas cuando no hay disponibles", async () => {
    const accionConsultarTours = vi.fn(async () => ({
      estado: "ok" as const,
      tours: [],
    }));
    renderAsistente({ accionConsultarTours });
    completarPaso1();

    fireEvent.change(screen.getByLabelText(/^Idioma/), {
      target: { value: "2" },
    });

    expect(
      await screen.findByText(
        "No hay tours disponibles para esta fecha e idioma.",
      ),
    ).toBeTruthy();
    const cambiarFecha = screen.getByRole("button", { name: "Cambiar fecha" });
    expect(screen.getByRole("button", { name: "Probar otro idioma" })).toBeTruthy();

    fireEvent.click(cambiarFecha);
    expect(
      screen.getByRole("heading", { level: 2, name: "Elige exposición y fecha" }),
    ).toBeTruthy();
    expect(
      (screen.getByLabelText(/^Fecha de visita/) as HTMLInputElement).value,
    ).toBe("2026-04-14");
  });

  it("muestra error al consultar tours y permite reintentar", async () => {
    const accionConsultarTours = vi
      .fn()
      .mockResolvedValueOnce({
        estado: "error",
        motivo: "No pudimos consultar los tours disponibles.",
      })
      .mockResolvedValueOnce({ estado: "ok", tours });
    renderAsistente({ accionConsultarTours });
    completarPaso1();

    fireEvent.change(screen.getByLabelText(/^Idioma/), {
      target: { value: "1" },
    });

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(
        /No pudimos consultar los tours disponibles/,
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(
      await screen.findByRole("radio", { name: /Sofía Vargas/ }),
    ).toBeTruthy();
    expect(accionConsultarTours).toHaveBeenCalledTimes(2);
  });

  it("valida cantidad contra cupo restante y exige nombres y apellidos por visitante", async () => {
    renderAsistente();
    completarPaso1();
    await completarPaso2();

    expect(
      screen.getByRole("heading", { level: 2, name: "Entradas y visitantes" }),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/^Tipo de entrada/), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText(/^Cantidad de visitantes/), {
      target: { value: "4" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Continuar al pago/ }));

    expect(
      screen.getByText(
        "Solo quedan 3 cupos disponibles para este tour en la fecha elegida.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 2, name: "Entradas y visitantes" }),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/^Cantidad de visitantes/), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Continuar al pago/ }));

    expect(
      screen.getAllByText("Ingresa los nombres del visitante."),
    ).toHaveLength(2);
    expect(
      screen.getAllByText("Ingresa los apellidos del visitante."),
    ).toHaveLength(2);
    expect(
      screen.getByRole("heading", { level: 2, name: "Entradas y visitantes" }),
    ).toBeTruthy();
  });

  it("conserva los datos al volver a pasos anteriores", async () => {
    renderAsistente();
    await llegarAlPago();

    expect(
      screen.getByRole("heading", { level: 2, name: "Resumen y pago simulado" }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Volver/ }));
    expect(
      screen.getByRole("heading", { level: 2, name: "Entradas y visitantes" }),
    ).toBeTruthy();
    expect(
      (screen.getByLabelText(/^Tipo de entrada/) as HTMLSelectElement).value,
    ).toBe("2");
    expect(
      (screen.getByLabelText(/^Cantidad de visitantes/) as HTMLInputElement)
        .value,
    ).toBe("2");
    const grupo1 = screen.getByRole("group", { name: "Visitante 1" });
    expect(
      (within(grupo1).getByLabelText(/^Nombres/) as HTMLInputElement).value,
    ).toBe("Ana");

    fireEvent.click(screen.getByRole("button", { name: /Volver/ }));
    expect(
      screen.getByRole("heading", { level: 2, name: "Elige idioma y tour" }),
    ).toBeTruthy();
    await waitFor(() =>
      expect(
        (screen.getByLabelText(/^Idioma/) as HTMLSelectElement).value,
      ).toBe("1"),
    );
    const radioSofia = await screen.findByRole("radio", {
      name: /Sofía Vargas/,
    });
    expect(radioSofia.getAttribute("aria-checked")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: /Volver/ }));
    expect(
      (screen.getByLabelText(/^Exposición/) as HTMLSelectElement).value,
    ).toBe("3");
    expect(
      (screen.getByLabelText(/^Fecha de visita/) as HTMLInputElement).value,
    ).toBe("2026-04-14");
  });

  it("muestra resumen con descuento y total, rechaza pago y permite reintentar", async () => {
    const accionReservar = vi
      .fn()
      .mockResolvedValueOnce({
        estado: "rechazada",
        codigo: "pago_rechazado",
        motivo:
          "El pago fue rechazado. No se guardó ningún boleto; puedes intentarlo de nuevo.",
      })
      .mockResolvedValueOnce(respuestaConfirmada);
    const { accionReservar: accion } = renderAsistente({ accionReservar });
    await llegarAlPago();

    expect(
      screen.getByRole("heading", { level: 2, name: "Resumen y pago simulado" }),
    ).toBeTruthy();
    expect(screen.getByText("Estudiante (20 % de descuento)")).toBeTruthy();
    expect(screen.getAllByText(/\$\s*25\.000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$\s*5\.000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$\s*20\.000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$\s*40\.000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Sofía Vargas/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/09:00 – 11:00/).length).toBeGreaterThan(0);

    const etiquetaRechazado = screen.getByText("Pago rechazado").closest("label");
    expect(etiquetaRechazado).not.toBeNull();
    fireEvent.click(etiquetaRechazado!);
    fireEvent.click(
      screen.getByRole("button", { name: /Pagar y confirmar reserva/ }),
    );

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(
        /El pago fue rechazado/,
      ),
    );
    expect(accion).toHaveBeenCalledWith({
      exhibitionId: 3,
      ticketTypeId: 2,
      tourId: 20,
      languageId: 1,
      visitDate: "2026-04-14",
      visitantes: [
        { names: "Ana", surnames: "Pérez" },
        { names: "Luis", surnames: "Gómez" },
      ],
      resultadoPagoForzado: "rechazado",
    });
    expect(
      screen.getByRole("heading", { level: 2, name: "Resumen y pago simulado" }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("radio", { name: /Pago aprobado/ }));
    fireEvent.click(
      screen.getByRole("button", { name: /Pagar y confirmar reserva/ }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { level: 2, name: "Reserva confirmada" }),
      ).toBeTruthy(),
    );
    expect(accion).toHaveBeenCalledTimes(2);
    expect(accion).toHaveBeenLastCalledWith({
      exhibitionId: 3,
      ticketTypeId: 2,
      tourId: 20,
      languageId: 1,
      visitDate: "2026-04-14",
      visitantes: [
        { names: "Ana", surnames: "Pérez" },
        { names: "Luis", surnames: "Gómez" },
      ],
      resultadoPagoForzado: "aprobado",
    });
  });

  it("muestra error de compensación por fallo de persistencia sin confirmar la reserva", async () => {
    const accionReservar = vi.fn(
      async (): Promise<RespuestaReservaUI> => ({
        estado: "error_persistencia",
        motivo:
          "No se pudo guardar la reserva. El pago simulado fue reembolsado; no se emitió ningún boleto.",
        reembolsado: true,
      }),
    );
    renderAsistente({ accionReservar });
    await llegarAlPago();

    fireEvent.click(
      screen.getByRole("button", { name: /Pagar y confirmar reserva/ }),
    );

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(/reembolsado/),
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Resumen y pago simulado" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Reserva confirmada" }),
    ).toBeNull();
  });

  it("muestra 2 boletos con serial, QR y datos del tour; permite imprimir y descargar", async () => {
    const imprimir = vi.fn();
    vi.stubGlobal("print", imprimir);
    window.print = imprimir;
    renderAsistente();
    await llegarAlPago();

    fireEvent.click(
      screen.getByRole("button", { name: /Pagar y confirmar reserva/ }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { level: 2, name: "Reserva confirmada" }),
      ).toBeTruthy(),
    );

    expect(screen.getByText(/Pago simulado/)).toBeTruthy();
    expect(screen.getByText("MA-10-firma-ana")).toBeTruthy();
    expect(screen.getByText("MA-11-firma-luis")).toBeTruthy();
    expect(screen.getAllByText(/Sofía Vargas/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Martes · 09:00 – 11:00/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Luz y materia/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/14 de abril de 2026/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Español/).length).toBeGreaterThan(0);

    const imagenesQr = screen.getAllByRole("img", { name: /Código QR/ });
    expect(imagenesQr).toHaveLength(2);
    expect(imagenesQr[0].getAttribute("src")).toBe(
      "data:image/png;base64,QRANA",
    );

    const descargas = screen.getAllByRole("link", { name: /Descargar QR/ });
    expect(descargas).toHaveLength(2);
    expect(descargas[0].getAttribute("href")).toBe(
      "data:image/png;base64,QRANA",
    );
    expect(descargas[0].getAttribute("download")).toBe(
      "qr-MA-10-firma-ana.png",
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Imprimir comprobante/ }),
    );
    expect(imprimir).toHaveBeenCalledTimes(1);
  });

  it("protege contra envíos duplicados mientras se procesa el pago", async () => {
    let resolver: (valor: RespuestaReservaUI) => void = () => {};
    const accionReservar = vi.fn(
      () =>
        new Promise<RespuestaReservaUI>((resolve) => {
          resolver = resolve;
        }),
    );
    renderAsistente({ accionReservar });
    await llegarAlPago();

    const botonPagar = screen.getByRole("button", {
      name: /Pagar y confirmar reserva/,
    });
    fireEvent.click(botonPagar);
    fireEvent.click(botonPagar);

    expect(accionReservar).toHaveBeenCalledTimes(1);
    const procesando = screen.getByRole("button", {
      name: /Procesando pago/,
    }) as HTMLButtonElement;
    expect(procesando.disabled).toBe(true);

    resolver(respuestaConfirmada);
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { level: 2, name: "Reserva confirmada" }),
      ).toBeTruthy(),
    );
  });

  it("muestra un aviso cuando no hay exposiciones disponibles", () => {
    renderAsistente({ exposiciones: [] });

    expect(screen.getByRole("alert").textContent).toMatch(
      /No hay exposiciones disponibles/,
    );
  });
});
