import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GestionReservaVisita } from "./gestion-reserva-visita";
import type {
  BoletoReservaTaquillaUI,
  RespuestaReservaTaquillaUI,
  RespuestaToursTaquillaUI,
  TourDisponibleTaquillaUI,
} from "./tipos-visita-guiada";

const { toastSuccessMock, toastErrorMock } = vi.hoisted(() => ({
  toastSuccessMock: vi.fn(),
  toastErrorMock: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
}));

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

const tours: TourDisponibleTaquillaUI[] = [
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

const boletos: BoletoReservaTaquillaUI[] = [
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

const respuestaConfirmada: RespuestaReservaTaquillaUI = {
  estado: "confirmada",
  boletos,
  total: 40000,
  idTransaccion: "sim-taquilla-1",
  tour: {
    id: 20,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
    idioma: { id: 1, tag: "es" },
  },
};

const accionConsultarMock =
  vi.fn<
    (consulta: { visitDate: string; languageId: number }) => Promise<RespuestaToursTaquillaUI>
  >();
const accionReservarMock = vi.fn<
  (comando: unknown) => Promise<RespuestaReservaTaquillaUI>
>();

function renderReserva() {
  return render(
    <GestionReservaVisita
      exposiciones={exposiciones}
      tiposEntrada={tiposEntrada}
      idiomas={idiomas}
      accionConsultarTours={accionConsultarMock}
      accionReservar={accionReservarMock}
    />,
  );
}

async function completarPaso1(fecha = "2026-04-14") {
  fireEvent.change(screen.getByRole("combobox", { name: /^Exposición/ }), {
    target: { value: "3" },
  });
  fireEvent.change(screen.getByLabelText(/^Fecha de visita/), {
    target: { value: fecha },
  });
  fireEvent.click(
    screen.getByRole("button", { name: /Continuar a idioma y tour/ }),
  );
  await screen.findByRole("heading", { level: 2, name: "Idioma y tour" });
}

async function completarPaso2(nombreTour = /Sofía Vargas/) {
  fireEvent.change(screen.getByRole("combobox", { name: /^Idioma/ }), {
    target: { value: "1" },
  });
  const radio = await screen.findByRole("radio", { name: nombreTour });
  fireEvent.click(radio);
  fireEvent.click(
    screen.getByRole("button", { name: /Continuar a tipo y cantidad/ }),
  );
  await screen.findByRole("heading", {
    level: 2,
    name: "Tipo de entrada y cantidad",
  });
}

function completarPaso3(cantidad = "2") {
  fireEvent.change(screen.getByRole("combobox", { name: /^Tipo de entrada/ }), {
    target: { value: "2" },
  });
  fireEvent.change(screen.getByLabelText(/^Cantidad de visitantes/), {
    target: { value: cantidad },
  });
  fireEvent.click(
    screen.getByRole("button", { name: /Continuar a visitantes/ }),
  );
}

async function completarPaso4() {
  await screen.findByRole("heading", {
    level: 2,
    name: "Datos de los visitantes",
  });
  for (let indice = 0; indice < 2; indice++) {
    const grupo = screen.getByRole("group", {
      name: `Visitante ${indice + 1}`,
    });
    fireEvent.change(within(grupo).getByLabelText(/^Nombres/), {
      target: { value: indice === 0 ? "Ana" : "Luis" },
    });
    fireEvent.change(within(grupo).getByLabelText(/^Apellidos/), {
      target: { value: indice === 0 ? "Pérez" : "Gómez" },
    });
  }
  fireEvent.click(
    screen.getByRole("button", { name: /Continuar al resumen/ }),
  );
  await screen.findByRole("heading", {
    level: 2,
    name: "Resumen y pago simulado",
  });
}

async function llegarAlPago() {
  await completarPaso1();
  await completarPaso2();
  completarPaso3("2");
  await completarPaso4();
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Gestión de reserva de visita guiada en taquilla", () => {
  beforeEach(() => {
    accionConsultarMock.mockReset();
    accionReservarMock.mockReset();
    toastSuccessMock.mockReset();
    toastErrorMock.mockReset();
    accionConsultarMock.mockResolvedValue({ estado: "ok", tours });
  });

  it("valida exposición y fecha por campo", async () => {
    renderReserva();

    fireEvent.click(
      screen.getByRole("button", { name: /Continuar a idioma y tour/ }),
    );

    expect(
      await screen.findByText("Selecciona una exposición disponible."),
    ).toBeTruthy();
    expect(
      screen.getByText("Selecciona una fecha de visita válida."),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 2, name: "Exposición y fecha" }),
    ).toBeTruthy();

    fireEvent.change(screen.getByRole("combobox", { name: /^Exposición/ }), {
      target: { value: "3" },
    });
    fireEvent.change(screen.getByLabelText(/^Fecha de visita/), {
      target: { value: "2026-07-01" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Continuar a idioma y tour/ }),
    );

    expect(
      await screen.findByText(
        /solo está disponible entre 15 de marzo de 2026 y 30 de junio de 2026/,
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 2, name: "Exposición y fecha" }),
    ).toBeTruthy();
  });

  it("muestra estado vacío sin tours y permite cambiar filtros", async () => {
    accionConsultarMock.mockResolvedValue({ estado: "ok", tours: [] });
    renderReserva();

    await completarPaso1();
    fireEvent.change(screen.getByRole("combobox", { name: /^Idioma/ }), {
      target: { value: "1" },
    });

    expect(
      await screen.findByText(
        "No hay tours disponibles para esta fecha e idioma.",
      ),
    ).toBeTruthy();
    expect(accionConsultarMock).toHaveBeenCalledWith({
      visitDate: "2026-04-14",
      languageId: 1,
    });

    fireEvent.click(screen.getByRole("button", { name: "Cambiar fecha" }));
    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Exposición y fecha",
      }),
    ).toBeTruthy();
  });

  it("valida idioma y tour, y muestra los tours disponibles ordenados", async () => {
    renderReserva();
    await completarPaso1();

    fireEvent.click(
      screen.getByRole("button", { name: /Continuar a tipo y cantidad/ }),
    );
    expect(
      await screen.findByText("Selecciona un idioma para la visita."),
    ).toBeTruthy();

    fireEvent.change(screen.getByRole("combobox", { name: /^Idioma/ }), {
      target: { value: "1" },
    });
    const radios = await screen.findAllByRole("radio");
    expect(radios).toHaveLength(2);
    expect(radios[0]).toBe(
      screen.getByRole("radio", { name: /Sofía Vargas/ }),
    );
    expect(radios[1]).toBe(screen.getByRole("radio", { name: /Mateo Ruiz/ }));

    fireEvent.click(
      screen.getByRole("button", { name: /Continuar a tipo y cantidad/ }),
    );
    expect(
      await screen.findByText("Selecciona un tour disponible."),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 2, name: "Idioma y tour" }),
    ).toBeTruthy();
  });

  it("bloquea una cantidad mayor al cupo restante del tour", async () => {
    accionConsultarMock.mockResolvedValue({
      estado: "ok",
      tours: [
        {
          ...tours[0],
          maxCapacity: 5,
          cupoOcupado: 3,
          cupoRestante: 2,
        },
      ],
    });
    renderReserva();
    await completarPaso1();
    await completarPaso2();
    completarPaso3("3");

    expect(
      await screen.findByText(
        "Solo quedan 2 cupos disponibles para este tour en la fecha elegida.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Tipo de entrada y cantidad",
      }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", {
        level: 2,
        name: "Datos de los visitantes",
      }),
    ).toBeNull();
  });

  it("valida nombres y apellidos de cada visitante", async () => {
    renderReserva();
    await completarPaso1();
    await completarPaso2();
    completarPaso3("2");
    await screen.findByRole("heading", {
      level: 2,
      name: "Datos de los visitantes",
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Continuar al resumen/ }),
    );

    expect(
      (await screen.findAllByText("Ingresa los nombres del visitante.")).length,
    ).toBe(2);
    expect(
      screen.getAllByText("Ingresa los apellidos del visitante.").length,
    ).toBe(2);
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Datos de los visitantes",
      }),
    ).toBeTruthy();
  });

  it("muestra resumen de precios, procesa pago aprobado y emite comprobante con QR y datos del tour", async () => {
    accionReservarMock.mockResolvedValue(respuestaConfirmada);
    const imprimir = vi.fn();
    vi.stubGlobal("print", imprimir);
    window.print = imprimir;

    renderReserva();
    await llegarAlPago();

    expect(screen.getByText("Estudiante (20 % de descuento)")).toBeTruthy();
    expect(screen.getAllByText(/Sofía Vargas/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Martes/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$\s*25\.000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$\s*5\.000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$\s*20\.000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$\s*40\.000/).length).toBeGreaterThan(0);

    fireEvent.click(
      screen.getByRole("button", {
        name: /Confirmar pago y emitir boletos/,
      }),
    );

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Reserva confirmada",
      }),
    ).toBeTruthy();
    expect(accionReservarMock).toHaveBeenCalledTimes(1);
    expect(accionReservarMock).toHaveBeenCalledWith({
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
    expect(toastSuccessMock).toHaveBeenCalled();

    expect(screen.getByText("MA-10-firma-ana")).toBeTruthy();
    expect(screen.getByText("MA-11-firma-luis")).toBeTruthy();
    const imagenes = screen.getAllByRole("img", {
      name: /Código QR del boleto/,
    });
    expect(imagenes).toHaveLength(2);
    expect(imagenes[0].getAttribute("src")).toBe(
      "data:image/png;base64,QRANA",
    );
    expect(imagenes[1].getAttribute("src")).toBe(
      "data:image/png;base64,QRLUIS",
    );

    const descargas = screen.getAllByRole("link", { name: /Descargar QR/ });
    expect(descargas).toHaveLength(2);
    expect(descargas[0].getAttribute("download")).toBe(
      "qr-MA-10-firma-ana.png",
    );

    expect(screen.getByText(/Guía/)).toBeTruthy();
    expect(screen.getAllByText(/Sofía Vargas/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Martes · 09:00 – 11:00/)).toBeTruthy();
    expect(screen.getByText("Español")).toBeTruthy();

    const consulta = screen.getByRole("link", { name: "Consultar reserva" });
    expect(consulta.getAttribute("href")).toBe(
      "/admin/reservas?fecha=2026-04-14&exposicion=3",
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Imprimir comprobante/ }),
    );
    expect(imprimir).toHaveBeenCalledTimes(1);
  });

  it("pago rechazado no emite boletos y permite reintentar conservando datos", async () => {
    accionReservarMock
      .mockResolvedValueOnce({
        estado: "rechazada",
        codigo: "pago_rechazado",
        motivo:
          "El pago fue rechazado. No se guardó ningún boleto; puedes intentarlo de nuevo.",
      })
      .mockResolvedValueOnce(respuestaConfirmada);

    renderReserva();
    await llegarAlPago();

    const etiquetaRechazado = screen.getByText("Pago rechazado").closest("label");
    expect(etiquetaRechazado).not.toBeNull();
    fireEvent.click(etiquetaRechazado!);
    fireEvent.click(
      screen.getByRole("button", {
        name: /Confirmar pago y emitir boletos/,
      }),
    );

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(
        /El pago fue rechazado/,
      ),
    );
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Resumen y pago simulado",
      }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Reserva confirmada" }),
    ).toBeNull();
    expect(toastErrorMock).toHaveBeenCalled();
    expect(accionReservarMock).toHaveBeenCalledWith(
      expect.objectContaining({ resultadoPagoForzado: "rechazado" }),
    );

    fireEvent.click(screen.getByRole("radio", { name: /Pago aprobado/ }));
    fireEvent.click(
      screen.getByRole("button", {
        name: /Confirmar pago y emitir boletos/,
      }),
    );

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Reserva confirmada",
      }),
    ).toBeTruthy();
    expect(accionReservarMock).toHaveBeenCalledTimes(2);
    expect(accionReservarMock).toHaveBeenLastCalledWith({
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

  it("muestra error de compensación sin emitir boletos cuando falla la persistencia", async () => {
    accionReservarMock.mockResolvedValue({
      estado: "error_persistencia",
      motivo:
        "No se pudo guardar la reserva. El pago simulado fue reembolsado; no se emitió ningún boleto.",
      reembolsado: true,
    });

    renderReserva();
    await llegarAlPago();
    fireEvent.click(
      screen.getByRole("button", {
        name: /Confirmar pago y emitir boletos/,
      }),
    );

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(/reembolsado/),
    );
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Resumen y pago simulado",
      }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Reserva confirmada" }),
    ).toBeNull();
  });

  it("bloquea envíos duplicados mientras el pago está en curso", async () => {
    let resolver: (valor: RespuestaReservaTaquillaUI) => void = () => {};
    const pendiente = new Promise<RespuestaReservaTaquillaUI>((resolve) => {
      resolver = resolve;
    });
    accionReservarMock.mockReturnValue(pendiente);

    renderReserva();
    await llegarAlPago();

    const boton = screen.getByRole("button", {
      name: /Confirmar pago y emitir boletos/,
    });
    fireEvent.click(boton);
    fireEvent.click(boton);

    await waitFor(() =>
      expect(accionReservarMock).toHaveBeenCalledTimes(1),
    );
    resolver(respuestaConfirmada);
    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Reserva confirmada",
      }),
    ).toBeTruthy();
    expect(accionReservarMock).toHaveBeenCalledTimes(1);
  });
});
