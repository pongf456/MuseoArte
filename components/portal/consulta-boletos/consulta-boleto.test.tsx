import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConsultaBoleto } from "./consulta-boleto";
import type {
  BoletoDetalleConsultaUI,
  RespuestaCancelacionReservaUI,
  RespuestaConsultaBoletoUI,
} from "./tipos";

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

const boletoSinTour: BoletoDetalleConsultaUI = {
  id: 7,
  serial: "MA-7-firma_abc-123",
  names: "Ana",
  surnames: "Pérez",
  exhibition: { id: 3, title: "Luz y materia" },
  ticketType: { id: 2, tag: "Estudiante", discountPercentage: 20 },
  tourId: null,
  unitPrice: 25000,
  finalPrice: 20000,
  visitDate: "2026-04-10",
  purchasedAt: "2026-04-01T15:30:00.000Z",
  incluyeVisitaGuiada: false,
  tour: null,
  qrDataUrl: "data:image/png;base64,QR",
};

const boletoConTour: BoletoDetalleConsultaUI = {
  ...boletoSinTour,
  id: 12,
  serial: "MA-12-firma_tour-456",
  tourId: 20,
  incluyeVisitaGuiada: true,
  tour: {
    id: 20,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
  },
};

function respuestaEncontrada(
  boleto: BoletoDetalleConsultaUI,
): RespuestaConsultaBoletoUI {
  return { estado: "encontrado", boleto };
}

function llenarDatos(
  id = "7",
  nombres = "  Ana ",
  apellidos = " Pérez  ",
) {
  fireEvent.change(screen.getByLabelText(/^ID del boleto/), {
    target: { value: id },
  });
  fireEvent.change(screen.getByLabelText(/^Nombres del visitante/), {
    target: { value: nombres },
  });
  fireEvent.change(screen.getByLabelText(/^Apellidos del visitante/), {
    target: { value: apellidos },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("ConsultaBoleto (visitante)", () => {
  it("valida los campos de datos sin llamar a la acción", async () => {
    const accion = vi.fn();
    render(<ConsultaBoleto accionConsultar={accion} />);

    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));

    expect(
      await screen.findByText(
        "Ingresa un ID de boleto válido (número entero positivo).",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Ingresa los nombres del visitante.")).toBeTruthy();
    expect(screen.getByText("Ingresa los apellidos del visitante.")).toBeTruthy();
    expect(accion).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/^ID del boleto/), {
      target: { value: "0" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));
    expect(
      await screen.findByText(
        "Ingresa un ID de boleto válido (número entero positivo).",
      ),
    ).toBeTruthy();
    expect(accion).not.toHaveBeenCalled();
  });

  it("valida el serial vacío y con formato inválido sin llamar a la acción", async () => {
    const accion = vi.fn();
    render(<ConsultaBoleto accionConsultar={accion} />);

    fireEvent.click(screen.getByRole("radio", { name: /Con serial/ }));
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));

    expect(
      await screen.findByText("Ingresa o pega el serial del boleto."),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/^Serial del boleto/), {
      target: { value: "MA-abc-sin-id" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));

    expect(
      await screen.findByText(/El serial no tiene un formato válido/),
    ).toBeTruthy();
    expect(accion).not.toHaveBeenCalled();
  });

  it("consulta con ID y datos y muestra detalle, QR e impresión sin visita guiada", async () => {
    const accion = vi.fn(async () => respuestaEncontrada(boletoSinTour));
    const imprimir = vi.fn();
    vi.stubGlobal("print", imprimir);
    render(<ConsultaBoleto accionConsultar={accion} />);

    llenarDatos();
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));

    expect(
      await screen.findByRole("heading", { name: "Boleto encontrado" }),
    ).toBeTruthy();
    expect(accion).toHaveBeenCalledWith({
      modo: "datos",
      boletoId: 7,
      names: "Ana",
      surnames: "Pérez",
    });
    expect(screen.getByText("Boleto #7")).toBeTruthy();
    expect(screen.getByText("Ana Pérez")).toBeTruthy();
    expect(screen.getByText("Luz y materia")).toBeTruthy();
    expect(screen.getByText("Estudiante (20% de descuento)")).toBeTruthy();
    expect(
      screen.getByText("Este boleto no incluye visita guiada."),
    ).toBeTruthy();
    expect(screen.getByText(boletoSinTour.serial)).toBeTruthy();

    const qr = screen.getByRole("img", {
      name: `Código QR del boleto ${boletoSinTour.serial}`,
    });
    expect(qr.getAttribute("src")).toBe("data:image/png;base64,QR");
    expect(
      screen
        .getByRole("link", { name: /Descargar QR/ })
        .getAttribute("download"),
    ).toBe(`qr-${boletoSinTour.serial}.png`);

    fireEvent.click(screen.getByRole("button", { name: "Imprimir boleto" }));
    expect(imprimir).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole("button", { name: "Consultar otro boleto" }),
    );
    expect(
      screen.getByRole("button", { name: "Consultar boleto" }),
    ).toBeTruthy();
    expect(screen.queryByText("Boleto encontrado")).toBeNull();
  });

  it("consulta con serial y muestra los datos del tour con guía y horario", async () => {
    const accion = vi.fn(async () => respuestaEncontrada(boletoConTour));
    render(<ConsultaBoleto accionConsultar={accion} />);

    fireEvent.click(screen.getByRole("radio", { name: /Con serial/ }));
    fireEvent.change(screen.getByLabelText(/^Serial del boleto/), {
      target: { value: `  ${boletoConTour.serial}  ` },
    });
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));

    expect(
      await screen.findByRole("heading", { name: "Boleto encontrado" }),
    ).toBeTruthy();
    expect(accion).toHaveBeenCalledWith({
      modo: "serial",
      serial: boletoConTour.serial,
    });
    expect(
      screen.getByRole("heading", { level: 4, name: "Visita guiada" }),
    ).toBeTruthy();
    expect(screen.getByText("Sofía Vargas")).toBeTruthy();
    expect(screen.getByText(/Martes · 09:00 – 11:00/)).toBeTruthy();
  });

  it("muestra el mensaje genérico cuando no encuentra el boleto", async () => {
    const accion = vi.fn(async () => ({
      estado: "no_encontrado" as const,
      motivo:
        "No encontramos un boleto que coincida con los datos ingresados.",
    }));
    render(<ConsultaBoleto accionConsultar={accion} />);

    llenarDatos();
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toMatch(/No encontramos un boleto/);
    expect(screen.queryByText("Boleto encontrado")).toBeNull();
    expect(screen.queryByText(boletoSinTour.serial)).toBeNull();
  });

  it("muestra un error comprensible si la acción falla", async () => {
    const accion = vi.fn(async () => {
      throw new Error("DATABASE_URL faltante");
    });
    render(<ConsultaBoleto accionConsultar={accion} />);

    llenarDatos();
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toMatch(/No pudimos consultar el boleto/);
    expect(alerta.textContent).not.toMatch(/DATABASE_URL/);
  });

  it("evita doble envío mientras la consulta está en curso", async () => {
    let resolver: (respuesta: RespuestaConsultaBoletoUI) => void = () => {};
    const accion = vi.fn(
      () =>
        new Promise<RespuestaConsultaBoletoUI>((resolve) => {
          resolver = resolve;
        }),
    );
    render(<ConsultaBoleto accionConsultar={accion} />);

    llenarDatos();
    const boton = screen.getByRole("button", { name: "Consultar boleto" });
    fireEvent.click(boton);
    fireEvent.click(boton);

    await waitFor(() => expect(accion).toHaveBeenCalledTimes(1));
    const botonEnviando = screen.getByRole("button", {
      name: "Consultando…",
    }) as HTMLButtonElement;
    expect(botonEnviando.disabled).toBe(true);

    resolver(respuestaEncontrada(boletoSinTour));
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Boleto encontrado" }),
      ).toBeTruthy(),
    );
    expect(accion).toHaveBeenCalledTimes(1);
    // El botón de consulta desaparece al mostrar el resultado.
    expect(screen.queryByRole("button", { name: "Consultar boleto" })).toBeNull();
    const detalle = screen.getByRole("heading", { name: "Boleto #7" }).closest(
      "[data-slot=card]",
    );
    expect(detalle).not.toBeNull();
    expect(within(detalle as HTMLElement).getByText("Ana Pérez")).toBeTruthy();
  });
});

const boletoConTourFuturo: BoletoDetalleConsultaUI = {
  ...boletoConTour,
  id: 12,
  visitDate: "2099-04-10",
};

const boletoConTourPasado: BoletoDetalleConsultaUI = {
  ...boletoConTour,
  id: 12,
  visitDate: "2020-04-10",
};

function respuestaCancelada(
  boletoId: number,
): RespuestaCancelacionReservaUI {
  return {
    estado: "cancelada",
    boletoId,
    reembolso: {
      idTransaccion: `boleto-${boletoId}-1`,
      monto: 20000,
      simulado: true,
    },
  };
}

describe("ConsultaBoleto: cancelación de reserva de visita guiada", () => {
  it("muestra la acción solo si la visita guiada es cancelable", async () => {
    const accionConsultar = vi
      .fn()
      .mockResolvedValueOnce(respuestaEncontrada(boletoConTourFuturo));
    render(
      <ConsultaBoleto
        accionConsultar={accionConsultar}
        accionCancelar={vi.fn()}
      />,
    );

    llenarDatos("12", "Ana", "Pérez");
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));

    expect(
      await screen.findByRole("button", { name: "Cancelar reserva" }),
    ).toBeTruthy();
    expect(screen.queryByText(/ya ocurrió/)).toBeNull();
  });

  it("explica por qué no se puede cancelar un boleto sin visita guiada", async () => {
    const accionConsultar = vi.fn(async () =>
      respuestaEncontrada(boletoSinTour),
    );
    render(
      <ConsultaBoleto
        accionConsultar={accionConsultar}
        accionCancelar={vi.fn()}
      />,
    );

    llenarDatos();
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));

    expect(
      await screen.findByText(
        "Este boleto no corresponde a una reserva de visita guiada y no se puede cancelar.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cancelar reserva" })).toBeNull();
  });

  it("explica por qué no se puede cancelar una visita ya ocurrida", async () => {
    const accionConsultar = vi.fn(async () =>
      respuestaEncontrada(boletoConTourPasado),
    );
    render(
      <ConsultaBoleto
        accionConsultar={accionConsultar}
        accionCancelar={vi.fn()}
      />,
    );

    llenarDatos("12", "Ana", "Pérez");
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));

    expect(
      await screen.findByText(
        "Esta visita guiada ya ocurrió y no se puede cancelar.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cancelar reserva" })).toBeNull();
  });

  it("pide confirmación explícita con las consecuencias y permite mantener la reserva", async () => {
    const accionConsultar = vi.fn(async () =>
      respuestaEncontrada(boletoConTourFuturo),
    );
    const accionCancelar = vi.fn();
    render(
      <ConsultaBoleto
        accionConsultar={accionConsultar}
        accionCancelar={accionCancelar}
      />,
    );

    llenarDatos("12", "Ana", "Pérez");
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Cancelar reserva" }),
    );

    expect(
      screen.getByRole("heading", {
        name: "¿Cancelar esta reserva de visita guiada?",
      }),
    ).toBeTruthy();
    expect(
      screen.getByText(/se eliminará la reserva #12/i),
    ).toBeTruthy();
    expect(screen.getByText(/se liberará el cupo de la visita guiada/i)).toBeTruthy();
    expect(screen.getByText(/reembolso simulado/i)).toBeTruthy();
    expect(screen.getByText(/no se puede deshacer/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Mantener reserva" }));

    expect(
      screen.queryByRole("heading", {
        name: "¿Cancelar esta reserva de visita guiada?",
      }),
    ).toBeNull();
    expect(accionCancelar).not.toHaveBeenCalled();
  });

  it("cancela con los datos del visitante, muestra el reembolso simulado y permite otra consulta", async () => {
    const accionConsultar = vi.fn(async () =>
      respuestaEncontrada(boletoConTourFuturo),
    );
    const accionCancelar = vi.fn(async () => respuestaCancelada(12));
    render(
      <ConsultaBoleto
        accionConsultar={accionConsultar}
        accionCancelar={accionCancelar}
      />,
    );

    llenarDatos("12", "Ana", "Pérez");
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Cancelar reserva" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmar cancelación" }),
    );

    expect(
      await screen.findByRole("heading", { name: "Reserva cancelada" }),
    ).toBeTruthy();
    expect(accionCancelar).toHaveBeenCalledWith({
      modo: "datos",
      boletoId: 12,
      names: "Ana",
      surnames: "Pérez",
    });
    expect(screen.getByText(/reserva de visita guiada #12/i)).toBeTruthy();
    expect(screen.getByText(/20\.000/)).toBeTruthy();
    expect(screen.getByText("boleto-12-1")).toBeTruthy();
    expect(screen.queryByText("Boleto #12")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Consultar otro boleto" }));
    expect(screen.queryByRole("heading", { name: "Reserva cancelada" })).toBeNull();
    expect(screen.getByRole("button", { name: "Consultar boleto" })).toBeTruthy();
  });

  it("cancela con el serial firmado reutilizando las mismas credenciales", async () => {
    const accionConsultar = vi.fn(async () =>
      respuestaEncontrada(boletoConTourFuturo),
    );
    const accionCancelar = vi.fn(async () => respuestaCancelada(12));
    render(
      <ConsultaBoleto
        accionConsultar={accionConsultar}
        accionCancelar={accionCancelar}
      />,
    );

    fireEvent.click(screen.getByRole("radio", { name: /Con serial/ }));
    fireEvent.change(screen.getByLabelText(/^Serial del boleto/), {
      target: { value: boletoConTourFuturo.serial },
    });
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Cancelar reserva" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmar cancelación" }),
    );

    await waitFor(() =>
      expect(accionCancelar).toHaveBeenCalledWith({
        modo: "serial",
        serial: boletoConTourFuturo.serial,
      }),
    );
  });

  it("muestra el error controlado de cancelación sin cerrar el detalle", async () => {
    const accionConsultar = vi.fn(async () =>
      respuestaEncontrada(boletoConTourFuturo),
    );
    const accionCancelar = vi.fn(
      async (): Promise<RespuestaCancelacionReservaUI> => ({
        estado: "error",
        motivo:
          "No pudimos completar el reembolso simulado. La reserva no se canceló y se conserva intacta.",
      }),
    );
    render(
      <ConsultaBoleto
        accionConsultar={accionConsultar}
        accionCancelar={accionCancelar}
      />,
    );

    llenarDatos("12", "Ana", "Pérez");
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Cancelar reserva" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmar cancelación" }),
    );

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toMatch(/no se canceló y se conserva intacta/);
    expect(screen.getByText("Boleto #12")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Reserva cancelada" })).toBeNull();
  });

  it("muestra error genérico si la acción de cancelar lanza", async () => {
    const accionConsultar = vi.fn(async () =>
      respuestaEncontrada(boletoConTourFuturo),
    );
    const accionCancelar = vi.fn(async () => {
      throw new Error("DATABASE_URL faltante");
    });
    render(
      <ConsultaBoleto
        accionConsultar={accionConsultar}
        accionCancelar={accionCancelar}
      />,
    );

    llenarDatos("12", "Ana", "Pérez");
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Cancelar reserva" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmar cancelación" }),
    );

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toMatch(/No pudimos cancelar la reserva/);
    expect(alerta.textContent).not.toMatch(/DATABASE_URL/);
  });

  it("evita doble cancelación mientras la solicitud está en curso", async () => {
    const accionConsultar = vi.fn(async () =>
      respuestaEncontrada(boletoConTourFuturo),
    );
    let resolver: (respuesta: RespuestaCancelacionReservaUI) => void = () => {};
    const accionCancelar = vi.fn(
      () =>
        new Promise<RespuestaCancelacionReservaUI>((resolve) => {
          resolver = resolve;
        }),
    );
    render(
      <ConsultaBoleto
        accionConsultar={accionConsultar}
        accionCancelar={accionCancelar}
      />,
    );

    llenarDatos("12", "Ana", "Pérez");
    fireEvent.click(screen.getByRole("button", { name: "Consultar boleto" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Cancelar reserva" }),
    );
    const confirmar = screen.getByRole("button", {
      name: "Confirmar cancelación",
    });
    fireEvent.click(confirmar);
    fireEvent.click(confirmar);

    await waitFor(() => expect(accionCancelar).toHaveBeenCalledTimes(1));
    const cancelando = screen.getByRole("button", {
      name: "Cancelando…",
    }) as HTMLButtonElement;
    expect(cancelando.disabled).toBe(true);

    resolver(respuestaCancelada(12));
    expect(
      await screen.findByRole("heading", { name: "Reserva cancelada" }),
    ).toBeTruthy();
    expect(accionCancelar).toHaveBeenCalledTimes(1);
  });
});
