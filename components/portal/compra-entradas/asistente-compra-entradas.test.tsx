import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BoletoConfirmacionUI, RespuestaCompraUI } from "./tipos";
import { AsistenteCompraEntradas } from "./asistente-compra-entradas";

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

const boletos: BoletoConfirmacionUI[] = [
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

const respuestaConfirmada: RespuestaCompraUI = {
  estado: "confirmada",
  boletos,
  total: 40000,
  idTransaccion: "sim-test-1",
};

function completarPaso1() {
  fireEvent.change(screen.getByLabelText(/^Exposición/), {
    target: { value: "3" },
  });
  fireEvent.change(screen.getByLabelText(/^Fecha de visita/), {
    target: { value: "2026-04-10" },
  });
  fireEvent.change(screen.getByLabelText(/^Tipo de entrada/), {
    target: { value: "2" },
  });
  fireEvent.change(screen.getByLabelText(/^Cantidad de visitantes/), {
    target: { value: "2" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Continuar a visitantes/ }));
}

function completarPaso2() {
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
  fireEvent.click(screen.getByRole("button", { name: /Continuar al pago/ }));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AsistenteCompraEntradas", () => {
  it("valida el paso 1 y bloquea fechas fuera del rango de una exposición temporal", () => {
    const accionComprar = vi.fn(async () => respuestaConfirmada);
    render(
      <AsistenteCompraEntradas
        exposiciones={exposiciones}
        tiposEntrada={tiposEntrada}
        accionComprar={accionComprar}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 2, name: "Elige tu visita" }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Continuar a visitantes/ }));
    expect(screen.getByText("Selecciona una exposición disponible.")).toBeTruthy();
    expect(screen.getByText("Selecciona una fecha de visita válida.")).toBeTruthy();
    expect(screen.getByText("Selecciona un tipo de entrada.")).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/^Exposición/), {
      target: { value: "3" },
    });
    fireEvent.change(screen.getByLabelText(/^Fecha de visita/), {
      target: { value: "2026-07-01" },
    });
    fireEvent.change(screen.getByLabelText(/^Tipo de entrada/), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Continuar a visitantes/ }));

    expect(
      screen.getByText(/solo está disponible entre 15 de marzo de 2026 y 30 de junio de 2026/),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 2, name: "Elige tu visita" }),
    ).toBeTruthy();
  });

  it("exige nombres y apellidos por visitante antes de avanzar al pago", () => {
    const accionComprar = vi.fn(async () => respuestaConfirmada);
    render(
      <AsistenteCompraEntradas
        exposiciones={exposiciones}
        tiposEntrada={tiposEntrada}
        accionComprar={accionComprar}
      />,
    );

    completarPaso1();
    expect(
      screen.getByRole("heading", { level: 2, name: "Datos de los visitantes" }),
    ).toBeTruthy();
    expect(screen.getByRole("group", { name: "Visitante 1" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Visitante 2" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Continuar al pago/ }));

    expect(screen.getAllByText("Ingresa los nombres del visitante.")).toHaveLength(2);
    expect(screen.getAllByText("Ingresa los apellidos del visitante.")).toHaveLength(2);
    expect(
      screen.getByRole("heading", { level: 2, name: "Datos de los visitantes" }),
    ).toBeTruthy();
  });

  it("conserva los datos al volver a pasos anteriores", () => {
    const accionComprar = vi.fn(async () => respuestaConfirmada);
    render(
      <AsistenteCompraEntradas
        exposiciones={exposiciones}
        tiposEntrada={tiposEntrada}
        accionComprar={accionComprar}
      />,
    );

    completarPaso1();
    completarPaso2();
    expect(
      screen.getByRole("heading", { level: 2, name: "Resumen y pago simulado" }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Volver/ }));
    const grupo1 = screen.getByRole("group", { name: "Visitante 1" });
    const grupo2 = screen.getByRole("group", { name: "Visitante 2" });
    expect((within(grupo1).getByLabelText(/^Nombres/) as HTMLInputElement).value).toBe("Ana");
    expect((within(grupo1).getByLabelText(/^Apellidos/) as HTMLInputElement).value).toBe("Pérez");
    expect((within(grupo2).getByLabelText(/^Nombres/) as HTMLInputElement).value).toBe("Luis");

    fireEvent.click(screen.getByRole("button", { name: /Volver/ }));
    expect(
      (screen.getByLabelText(/^Exposición/) as HTMLSelectElement).value,
    ).toBe("3");
    expect(
      (screen.getByLabelText(/^Fecha de visita/) as HTMLInputElement).value,
    ).toBe("2026-04-10");
    expect(
      (screen.getByLabelText(/^Tipo de entrada/) as HTMLSelectElement).value,
    ).toBe("2");
    expect(
      (screen.getByLabelText(/^Cantidad de visitantes/) as HTMLInputElement).value,
    ).toBe("2");
  });

  it("muestra resumen con descuento y total, rechaza pago y permite reintentar", async () => {
    const accionComprar = vi
      .fn()
      .mockResolvedValueOnce({
        estado: "rechazada",
        codigo: "pago_rechazado",
        motivo:
          "El pago fue rechazado. No se guardó ningún boleto; puedes intentarlo de nuevo.",
      })
      .mockResolvedValueOnce(respuestaConfirmada);

    render(
      <AsistenteCompraEntradas
        exposiciones={exposiciones}
        tiposEntrada={tiposEntrada}
        accionComprar={accionComprar}
      />,
    );

    completarPaso1();
    completarPaso2();

    expect(
      screen.getByRole("heading", { level: 2, name: "Resumen y pago simulado" }),
    ).toBeTruthy();
    expect(
      screen.getByText("Estudiante (20 % de descuento)"),
    ).toBeTruthy();
    expect(screen.getAllByText(/\$\s*25\.000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$\s*5\.000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$\s*20\.000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$\s*40\.000/).length).toBeGreaterThan(0);

    const etiquetaRechazado = screen.getByText("Pago rechazado").closest("label");
    expect(etiquetaRechazado).not.toBeNull();
    fireEvent.click(etiquetaRechazado!);
    fireEvent.click(
      screen.getByRole("button", { name: /Pagar y confirmar compra/ }),
    );

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(
        /El pago fue rechazado/,
      ),
    );
    expect(accionComprar).toHaveBeenCalledWith({
      exhibitionId: 3,
      ticketTypeId: 2,
      visitDate: "2026-04-10",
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
      screen.getByRole("button", { name: /Pagar y confirmar compra/ }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { level: 2, name: "Compra confirmada" }),
      ).toBeTruthy(),
    );
    expect(accionComprar).toHaveBeenCalledTimes(2);
    expect(accionComprar).toHaveBeenLastCalledWith({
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

  it("muestra error de compensación por fallo de persistencia sin confirmar la compra", async () => {
    const accionComprar = vi.fn(async (): Promise<RespuestaCompraUI> => ({
      estado: "error_persistencia",
      motivo:
        "No se pudo guardar la compra. El pago simulado fue reembolsado; no se emitió ningún boleto.",
      reembolsado: true,
    }));
    render(
      <AsistenteCompraEntradas
        exposiciones={exposiciones}
        tiposEntrada={tiposEntrada}
        accionComprar={accionComprar}
      />,
    );

    completarPaso1();
    completarPaso2();
    fireEvent.click(
      screen.getByRole("button", { name: /Pagar y confirmar compra/ }),
    );

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(/reembolsado/),
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Resumen y pago simulado" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Compra confirmada" }),
    ).toBeNull();
  });

  it("muestra serial, QR por visitante y acciones de impresión y descarga", async () => {
    const accionComprar = vi.fn(async () => respuestaConfirmada);
    const imprimir = vi.fn();
    vi.stubGlobal("print", imprimir);
    window.print = imprimir;

    render(
      <AsistenteCompraEntradas
        exposiciones={exposiciones}
        tiposEntrada={tiposEntrada}
        accionComprar={accionComprar}
      />,
    );

    completarPaso1();
    completarPaso2();
    fireEvent.click(
      screen.getByRole("button", { name: /Pagar y confirmar compra/ }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { level: 2, name: "Compra confirmada" }),
      ).toBeTruthy(),
    );

    expect(screen.getByText(/Pago simulado/)).toBeTruthy();
    expect(screen.getByText("MA-10-firma-ana")).toBeTruthy();
    expect(screen.getByText("MA-11-firma-luis")).toBeTruthy();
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
    let resolver: (valor: RespuestaCompraUI) => void = () => {};
    const accionComprar = vi.fn(
      () =>
        new Promise<RespuestaCompraUI>((resolve) => {
          resolver = resolve;
        }),
    );

    render(
      <AsistenteCompraEntradas
        exposiciones={exposiciones}
        tiposEntrada={tiposEntrada}
        accionComprar={accionComprar}
      />,
    );

    completarPaso1();
    completarPaso2();

    const botonPagar = screen.getByRole("button", {
      name: /Pagar y confirmar compra/,
    });
    fireEvent.click(botonPagar);
    fireEvent.click(botonPagar);

    expect(accionComprar).toHaveBeenCalledTimes(1);
    const procesando = screen.getByRole("button", {
      name: /Procesando pago/,
    }) as HTMLButtonElement;
    expect(procesando.disabled).toBe(true);

    resolver(respuestaConfirmada);
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { level: 2, name: "Compra confirmada" }),
      ).toBeTruthy(),
    );
  });

  it("muestra un aviso cuando no hay exposiciones disponibles", () => {
    const accionComprar = vi.fn(async () => respuestaConfirmada);
    render(
      <AsistenteCompraEntradas
        exposiciones={[]}
        tiposEntrada={tiposEntrada}
        accionComprar={accionComprar}
      />,
    );

    expect(screen.getByRole("alert").textContent).toMatch(
      /No hay exposiciones disponibles/,
    );
  });
});
