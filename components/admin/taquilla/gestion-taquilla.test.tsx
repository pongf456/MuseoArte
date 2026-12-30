import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GestionTaquilla } from "./gestion-taquilla";
import type {
  BoletoConfirmacionTaquillaUI,
  RespuestaTaquillaUI,
} from "./tipos";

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

const boletos: BoletoConfirmacionTaquillaUI[] = [
  {
    id: 10,
    serial: "MA-10-firma-ana",
    names: "Ana",
    surnames: "Pérez",
    visitDate: "2026-04-10",
    unitPrice: 25000,
    finalPrice: 20000,
    qrDataUrl: "data:image/png;base64,QRANA",
  },
  {
    id: 11,
    serial: "MA-11-firma-luis",
    names: "Luis",
    surnames: "Gómez",
    visitDate: "2026-04-10",
    unitPrice: 25000,
    finalPrice: 20000,
    qrDataUrl: "data:image/png;base64,QRLUIS",
  },
];

const respuestaConfirmada: RespuestaTaquillaUI = {
  estado: "confirmada",
  boletos,
  total: 40000,
  idTransaccion: "sim-taquilla-1",
};

const accionVenderMock =
  vi.fn<
    (comando: unknown) => Promise<RespuestaTaquillaUI>
  >();

function renderTaquilla() {
  return render(
    <GestionTaquilla
      exposiciones={exposiciones}
      tiposEntrada={tiposEntrada}
      accionVender={accionVenderMock}
    />,
  );
}

async function completarExposicionYFecha(fecha = "2026-04-10") {
  fireEvent.change(screen.getByRole("combobox", { name: /^Exposición/ }), {
    target: { value: "3" },
  });
  fireEvent.change(screen.getByLabelText(/^Fecha de visita/), {
    target: { value: fecha },
  });
  fireEvent.click(
    screen.getByRole("button", { name: /Continuar a tipo de entrada/ }),
  );
}

async function completarTipoYCantidad(cantidad = "2") {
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

function completarVisitantes() {
  const grupo1 = screen.getByRole("group", { name: "Visitante 1" });
  const grupo2 = screen.getByRole("group", { name: "Visitante 2" });
  fireEvent.change(within(grupo1).getByLabelText(/^Nombres/), {
    target: { value: "Ana" },
  });
  fireEvent.change(within(grupo1).getByLabelText(/^Apellidos/), {
    target: { value: "Pérez" },
  });
  fireEvent.change(within(grupo2).getByLabelText(/^Nombres/), {
    target: { value: "Luis" },
  });
  fireEvent.change(within(grupo2).getByLabelText(/^Apellidos/), {
    target: { value: "Gómez" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: /Continuar al resumen/ }),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Gestión de taquilla", () => {
  beforeEach(() => {
    accionVenderMock.mockReset();
    toastSuccessMock.mockReset();
    toastErrorMock.mockReset();
  });

  it("valida exposición y fecha por campo y bloquea fechas fuera de vigencia", async () => {
    renderTaquilla();

    fireEvent.click(
      screen.getByRole("button", { name: /Continuar a tipo de entrada/ }),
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

    await completarExposicionYFecha("2026-07-01");

    expect(
      await screen.findByText(
        /solo está disponible entre 15 de marzo de 2026 y 30 de junio de 2026/,
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 2, name: "Exposición y fecha" }),
    ).toBeTruthy();
  });

  it("valida nombres y apellidos de cada visitante", async () => {
    renderTaquilla();
    await completarExposicionYFecha();
    await screen.findByRole("heading", {
      level: 2,
      name: "Tipo de entrada y cantidad",
    });
    await completarTipoYCantidad();
    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Datos de los visitantes",
      }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Continuar al resumen/ }),
    );

    expect(
      (await screen.findAllByText("Ingresa los nombres del visitante."))
        .length,
    ).toBe(2);
    expect(
      screen.getAllByText("Ingresa los apellidos del visitante.").length,
    ).toBe(2);
    expect(
      screen.getByRole("heading", { level: 2, name: "Datos de los visitantes" }),
    ).toBeTruthy();
  });

  it("muestra resumen con precio unitario, descuento y final, y emite boletos con serial y QR", async () => {
    accionVenderMock.mockResolvedValue(respuestaConfirmada);
    const imprimir = vi.fn();
    vi.stubGlobal("print", imprimir);
    window.print = imprimir;

    renderTaquilla();
    await completarExposicionYFecha();
    await screen.findByRole("heading", {
      level: 2,
      name: "Tipo de entrada y cantidad",
    });
    await completarTipoYCantidad();
    await screen.findByRole("heading", {
      level: 2,
      name: "Datos de los visitantes",
    });
    completarVisitantes();

    await screen.findByRole("heading", {
      level: 2,
      name: "Resumen de la venta",
    });
    expect(
      screen.getByText("Estudiante (20 % de descuento)"),
    ).toBeTruthy();
    expect(
      screen.getAllByText(/\$\s*25\.000/).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$\s*5\.000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$\s*20\.000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$\s*40\.000/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /Continuar al pago/ }));
    await screen.findByRole("heading", { level: 2, name: "Pago simulado" });

    fireEvent.click(
      screen.getByRole("button", {
        name: /Confirmar pago y emitir boletos/,
      }),
    );

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Comprobante de venta",
      }),
    ).toBeTruthy();
    expect(accionVenderMock).toHaveBeenCalledTimes(1);
    expect(accionVenderMock).toHaveBeenCalledWith({
      exhibitionId: 3,
      ticketTypeId: 2,
      visitDate: "2026-04-10",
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

  it("rechaza el pago sin emitir boletos y permite reintentar conservando los datos", async () => {
    accionVenderMock
      .mockResolvedValueOnce({
        estado: "rechazada",
        codigo: "pago_rechazado",
        motivo:
          "El pago fue rechazado. No se guardó ningún boleto; puedes intentarlo de nuevo.",
      })
      .mockResolvedValueOnce(respuestaConfirmada);

    renderTaquilla();
    await completarExposicionYFecha();
    await screen.findByRole("heading", {
      level: 2,
      name: "Tipo de entrada y cantidad",
    });
    await completarTipoYCantidad();
    await screen.findByRole("heading", {
      level: 2,
      name: "Datos de los visitantes",
    });
    completarVisitantes();
    await screen.findByRole("heading", {
      level: 2,
      name: "Resumen de la venta",
    });
    fireEvent.click(screen.getByRole("button", { name: /Continuar al pago/ }));
    await screen.findByRole("heading", { level: 2, name: "Pago simulado" });

    const etiquetaRechazado = screen.getByText("Pago rechazado").closest("label");
    expect(etiquetaRechazado).not.toBeNull();
    fireEvent.click(etiquetaRechazado!);
    fireEvent.click(
      screen.getByRole("button", {
        name: /Confirmar pago y emitir boletos/,
      }),
    );

    expect(
      await screen.findByRole("alert"),
    ).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toMatch(
      /El pago fue rechazado/,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Pago simulado" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Comprobante de venta" }),
    ).toBeNull();
    expect(toastErrorMock).toHaveBeenCalled();
    expect(accionVenderMock).toHaveBeenCalledWith(
      expect.objectContaining({ resultadoPagoForzado: "rechazado" }),
    );

    fireEvent.click(
      screen.getByRole("radio", { name: /Pago aprobado/ }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: /Confirmar pago y emitir boletos/,
      }),
    );

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Comprobante de venta",
      }),
    ).toBeTruthy();
    expect(accionVenderMock).toHaveBeenCalledTimes(2);
    expect(accionVenderMock).toHaveBeenLastCalledWith({
      exhibitionId: 3,
      ticketTypeId: 2,
      visitDate: "2026-04-10",
      visitantes: [
        { names: "Ana", surnames: "Pérez" },
        { names: "Luis", surnames: "Gómez" },
      ],
      resultadoPagoForzado: "aprobado",
    });
  });

  it("muestra error de compensación sin emitir boletos cuando falla la persistencia", async () => {
    accionVenderMock.mockResolvedValue({
      estado: "error_persistencia",
      motivo:
        "No se pudo guardar la compra. El pago simulado fue reembolsado; no se emitió ningún boleto.",
      reembolsado: true,
    });

    renderTaquilla();
    await completarExposicionYFecha();
    await screen.findByRole("heading", {
      level: 2,
      name: "Tipo de entrada y cantidad",
    });
    await completarTipoYCantidad();
    await screen.findByRole("heading", {
      level: 2,
      name: "Datos de los visitantes",
    });
    completarVisitantes();
    await screen.findByRole("heading", {
      level: 2,
      name: "Resumen de la venta",
    });
    fireEvent.click(screen.getByRole("button", { name: /Continuar al pago/ }));
    await screen.findByRole("heading", { level: 2, name: "Pago simulado" });

    fireEvent.click(
      screen.getByRole("button", {
        name: /Confirmar pago y emitir boletos/,
      }),
    );

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(/reembolsado/),
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Pago simulado" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Comprobante de venta" }),
    ).toBeNull();
  });
});
