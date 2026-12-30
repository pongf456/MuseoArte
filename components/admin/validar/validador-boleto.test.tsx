import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ResultadoValidarBoletoUI } from "./tipos";
import { ValidadorBoleto } from "./validador-boleto";

const { toastSuccessMock, toastErrorMock, decodeFromConstraintsMock, stopMock } =
  vi.hoisted(() => ({
    toastSuccessMock: vi.fn(),
    toastErrorMock: vi.fn(),
    decodeFromConstraintsMock: vi.fn(),
    stopMock: vi.fn(),
  }));

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
}));

vi.mock("@zxing/browser", () => ({
  BrowserQRCodeReader: class {
    decodeFromConstraints = (...args: unknown[]) =>
      decodeFromConstraintsMock(...args);
  },
}));

type CallbackEscaner = (
  resultado: { getText: () => string } | undefined,
  error: unknown,
  controls: { stop: () => void },
) => void;

const accionValidarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoValidarBoletoUI>>();

const boletoManualValido: ResultadoValidarBoletoUI = {
  estado: "valido",
  boleto: {
    id: 10,
    names: "Ana",
    surnames: "Pérez",
    exhibition: { id: 3, title: "Luz y materia" },
    ticketType: { id: 2, tag: "Estudiante", discountPercentage: 20 },
    visitDate: "2026-04-10",
    tour: null,
    serial: null,
  },
};

const boletoQrValido: ResultadoValidarBoletoUI = {
  estado: "valido",
  boleto: {
    id: 10,
    names: "Ana",
    surnames: "Pérez",
    exhibition: { id: 3, title: "Luz y materia" },
    ticketType: { id: 2, tag: "Estudiante", discountPercentage: 20 },
    visitDate: "2026-04-10",
    tour: {
      id: 20,
      guia: { id: 4, names: "Sofía", surnames: "Vargas" },
      horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
    },
    serial: "MA-10-firma-ana",
  },
};

function configurarCamaraDisponible() {
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia: vi.fn() },
  });
}

function configurarSinCamara() {
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: undefined,
  });
}

function renderValidador() {
  return render(<ValidadorBoleto accionValidar={accionValidarMock} />);
}

function seleccionarManual() {
  fireEvent.click(screen.getByRole("radio", { name: /Validación manual/ }));
}

function completarManual(id = "10", names = "Ana", surnames = "Pérez") {
  fireEvent.change(screen.getByLabelText(/^ID del boleto/), {
    target: { value: id },
  });
  fireEvent.change(screen.getByLabelText(/^Nombres del visitante/), {
    target: { value: names },
  });
  fireEvent.change(screen.getByLabelText(/^Apellidos del visitante/), {
    target: { value: surnames },
  });
}

describe("Validador de boletos", () => {
  beforeEach(() => {
    accionValidarMock.mockReset();
    toastSuccessMock.mockReset();
    toastErrorMock.mockReset();
    decodeFromConstraintsMock.mockReset();
    stopMock.mockReset();
    configurarCamaraDisponible();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("valida manualmente con ID, nombres y apellidos y muestra los datos principales", async () => {
    accionValidarMock.mockResolvedValue(boletoManualValido);
    renderValidador();

    seleccionarManual();
    completarManual();
    fireEvent.click(screen.getByRole("button", { name: /^Validar boleto$/ }));

    expect(
      await screen.findByRole("heading", { level: 2, name: "Boleto válido" }),
    ).toBeTruthy();
    expect(accionValidarMock).toHaveBeenCalledWith({
      modo: "datos",
      boletoId: 10,
      names: "Ana",
      surnames: "Pérez",
    });
    expect(screen.getByText("Ana Pérez")).toBeTruthy();
    expect(screen.getByText("Luz y materia")).toBeTruthy();
    expect(screen.getByText("10 de abril de 2026")).toBeTruthy();
    expect(
      screen.getByText("Estudiante (20 % de descuento)"),
    ).toBeTruthy();
    expect(screen.queryByText("Serial verificado")).toBeNull();
    expect(toastSuccessMock).toHaveBeenCalledWith("Boleto válido");
  });

  it("muestra Boleto inválido genérico sin datos del boleto", async () => {
    accionValidarMock.mockResolvedValue({
      estado: "invalido",
      mensaje: "Boleto inválido",
    });
    renderValidador();

    seleccionarManual();
    completarManual("10", "Otra", "Persona");
    fireEvent.click(screen.getByRole("button", { name: /^Validar boleto$/ }));

    expect(
      await screen.findByRole("heading", { level: 2, name: "Boleto inválido" }),
    ).toBeTruthy();
    expect(screen.queryByText(/Luz y materia/)).toBeNull();
    expect(screen.queryByText("Exposición")).toBeNull();
    expect(screen.queryByText("Serial verificado")).toBeNull();
    expect(screen.queryByText(/Ana Pérez/)).toBeNull();
    expect(toastErrorMock).toHaveBeenCalledWith("Boleto inválido");
  });

  it("valida campos manuales por campo antes de enviar la acción", async () => {
    renderValidador();

    seleccionarManual();
    fireEvent.click(screen.getByRole("button", { name: /^Validar boleto$/ }));

    expect(
      await screen.findByText("Ingresa el ID del boleto."),
    ).toBeTruthy();
    expect(
      screen.getByText("Ingresa los nombres del visitante."),
    ).toBeTruthy();
    expect(
      screen.getByText("Ingresa los apellidos del visitante."),
    ).toBeTruthy();
    expect(accionValidarMock).not.toHaveBeenCalled();

    completarManual("abc", "Ana", "Pérez");
    fireEvent.click(screen.getByRole("button", { name: /^Validar boleto$/ }));

    expect(
      await screen.findByText(
        "Ingresa un ID de boleto válido (número entero positivo).",
      ),
    ).toBeTruthy();
    expect(accionValidarMock).not.toHaveBeenCalled();
  });

  it("bloquea envíos duplicados mientras la validación está en curso", async () => {
    let resolver!: (valor: ResultadoValidarBoletoUI) => void;
    accionValidarMock.mockReturnValue(
      new Promise<ResultadoValidarBoletoUI>((resolve) => {
        resolver = resolve;
      }),
    );
    renderValidador();

    seleccionarManual();
    completarManual();
    const boton = screen.getByRole("button", { name: /^Validar boleto$/ });
    fireEvent.click(boton);
    fireEvent.click(boton);

    await waitFor(() => expect(accionValidarMock).toHaveBeenCalledTimes(1));
    expect(screen.getByText("Validando boleto…")).toBeTruthy();

    await act(async () => {
      resolver(boletoManualValido);
    });
    expect(
      await screen.findByRole("heading", { level: 2, name: "Boleto válido" }),
    ).toBeTruthy();
  });

  it("escanea un QR con la cámara simulada, detiene la lectura y muestra el serial verificado", async () => {
    accionValidarMock.mockResolvedValue(boletoQrValido);
    decodeFromConstraintsMock.mockImplementation(
      async (_constraints: unknown, _video: unknown, callback: CallbackEscaner) =>
        ({ stop: stopMock, callback }),
    );
    renderValidador();

    fireEvent.click(screen.getByRole("button", { name: /Activar cámara/ }));

    expect(
      await screen.findByText(/Apuntando al código QR/),
    ).toBeTruthy();
    await waitFor(() =>
      expect(decodeFromConstraintsMock).toHaveBeenCalledTimes(1),
    );

    const callback = decodeFromConstraintsMock.mock
      .calls[0][2] as CallbackEscaner;
    await act(async () => {
      callback(
        { getText: () => "MA-10-firma-ana" },
        undefined,
        { stop: stopMock },
      );
    });

    expect(
      await screen.findByRole("heading", { level: 2, name: "Boleto válido" }),
    ).toBeTruthy();
    expect(stopMock).toHaveBeenCalled();
    expect(accionValidarMock).toHaveBeenCalledWith({
      modo: "serial",
      serial: "MA-10-firma-ana",
    });
    expect(screen.getByText("Serial verificado")).toBeTruthy();
    expect(screen.getByText("MA-10-firma-ana")).toBeTruthy();
    expect(screen.getByText("Sofía Vargas")).toBeTruthy();
    expect(screen.getByText(/Martes · 09:00 – 11:00/)).toBeTruthy();
  });

  it("muestra permiso denegado y permite reintentar o pasar a validación manual", async () => {
    decodeFromConstraintsMock.mockRejectedValueOnce(
      Object.assign(new Error("denegado"), { name: "NotAllowedError" }),
    );
    renderValidador();

    fireEvent.click(screen.getByRole("button", { name: /Activar cámara/ }));

    expect(
      await screen.findByText("Permiso de cámara denegado"),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Reintentar escaneo/ }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Usar validación manual/ }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Usar validación manual/ }),
    );
    expect(screen.getByLabelText(/^ID del boleto/)).toBeTruthy();
    expect(screen.getByLabelText(/^Nombres del visitante/)).toBeTruthy();
  });

  it("muestra cámara no disponible y permite continuar con validación manual", async () => {
    configurarSinCamara();
    renderValidador();

    fireEvent.click(screen.getByRole("button", { name: /Activar cámara/ }));

    expect(await screen.findByText("Cámara no disponible")).toBeTruthy();
    expect(decodeFromConstraintsMock).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", { name: /Usar validación manual/ }),
    );
    completarManual();
    accionValidarMock.mockResolvedValue(boletoManualValido);
    fireEvent.click(screen.getByRole("button", { name: /^Validar boleto$/ }));

    expect(
      await screen.findByRole("heading", { level: 2, name: "Boleto válido" }),
    ).toBeTruthy();
  });
});
