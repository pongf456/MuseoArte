import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BoletoResumenDTO } from "@/modules/ventas/application";
import type { FiltrosBoletosOperador } from "@/modules/ventas/domain";
import { GestionReservas } from "./gestion-reservas";
import type {
  BoletoDetalleAdminUI,
  ResultadoCancelarReservaOperadorUI,
  ResultadoDetalleBoletoOperadorUI,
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

const exposiciones = [
  { id: 3, title: "Luz y materia" },
  { id: 4, title: "Colección permanente" },
];

const tiposEntrada = [
  { id: 1, tag: "General" },
  { id: 2, tag: "Estudiante" },
];

const boletoSinTour: BoletoResumenDTO = {
  id: 7,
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
};

const boletoConTour: BoletoResumenDTO = {
  ...boletoSinTour,
  id: 9,
  names: "Luis",
  surnames: "Gómez",
  exhibition: { id: 4, title: "Colección permanente" },
  ticketType: { id: 1, tag: "General", discountPercentage: 0 },
  tourId: 20,
  unitPrice: 10000,
  finalPrice: 10000,
  visitDate: "2026-04-12",
  incluyeVisitaGuiada: true,
};

const detalleConTour: BoletoDetalleAdminUI = {
  ...boletoConTour,
  serial: "MA-9-firma_tour",
  tour: {
    id: 20,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
  },
  qrDataUrl: "data:image/png;base64,QR9",
};

const detalleSinTour: BoletoDetalleAdminUI = {
  ...boletoSinTour,
  serial: "MA-7-firma_sin_tour",
  tour: null,
  qrDataUrl: "data:image/png;base64,QR7",
};

type AccionDetalle = (
  id: unknown,
) => Promise<ResultadoDetalleBoletoOperadorUI>;

type AccionCancelar = (
  id: unknown,
) => Promise<ResultadoCancelarReservaOperadorUI>;

function renderGestion(
  opciones: {
    filtros?: FiltrosBoletosOperador;
    boletos?: BoletoResumenDTO[];
    hayFiltros?: boolean;
    accion?: AccionDetalle;
    accionCancelar?: AccionCancelar;
  } = {},
) {
  const accionConsultarDetalle =
    opciones.accion ??
    vi.fn<AccionDetalle>(async () => ({ ok: true, boleto: detalleConTour }));
  render(
    <GestionReservas
      filtros={opciones.filtros ?? {}}
      boletos={opciones.boletos ?? [boletoConTour, boletoSinTour]}
      exposiciones={exposiciones}
      tiposEntrada={tiposEntrada}
      hayFiltros={opciones.hayFiltros ?? false}
      accionConsultarDetalle={accionConsultarDetalle}
      accionCancelarReserva={opciones.accionCancelar}
    />,
  );
  return { accionConsultarDetalle };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("listado y filtros de reservas del operador", () => {
  it("renderiza filtros GET hacia /admin/reservas con los valores aplicados", () => {
    renderGestion({
      filtros: {
        id: 7,
        nombre: "Ana",
        exhibitionId: 3,
        visitDate: "2026-04-10",
        ticketTypeId: 2,
      },
      hayFiltros: true,
    });

    const form = screen.getByRole("search", {
      name: "Filtrar boletos",
    }) as HTMLFormElement;
    expect(form.getAttribute("method")).toBe("get");
    expect(form.getAttribute("action")).toBe("/admin/reservas");

    const id = screen.getByLabelText(/^ID del boleto/) as HTMLInputElement;
    const nombre = screen.getByLabelText(
      /^Nombre del visitante/,
    ) as HTMLInputElement;
    const exposicion = screen.getByLabelText(
      /^Exposición/,
    ) as HTMLSelectElement;
    const fecha = screen.getByLabelText(
      /^Fecha de visita/,
    ) as HTMLInputElement;
    const tipo = screen.getByLabelText(
      /^Tipo de entrada/,
    ) as HTMLSelectElement;

    expect(id.value).toBe("7");
    expect(nombre.value).toBe("Ana");
    expect(exposicion.value).toBe("3");
    expect(fecha.value).toBe("2026-04-10");
    expect(tipo.value).toBe("2");
    expect(
      Array.from(exposicion.options).map((opcion) => opcion.textContent),
    ).toEqual(["Todas", "Luz y materia", "Colección permanente"]);
    expect(
      Array.from(tipo.options).map((opcion) => opcion.textContent),
    ).toEqual(["Todos", "General", "Estudiante"]);
    expect(screen.getByRole("button", { name: "Filtrar" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Limpiar filtros" }).getAttribute("href"),
    ).toBe("/admin/reservas");
  });

  it("envía todos los filtros juntos en el formulario GET", () => {
    renderGestion({ hayFiltros: true });
    const form = screen.getByRole("search", {
      name: "Filtrar boletos",
    }) as HTMLFormElement;

    fireEvent.change(screen.getByLabelText(/^ID del boleto/), {
      target: { value: "9" },
    });
    fireEvent.change(screen.getByLabelText(/^Nombre del visitante/), {
      target: { value: "Luis" },
    });
    fireEvent.change(screen.getByLabelText(/^Exposición/), {
      target: { value: "4" },
    });
    fireEvent.change(screen.getByLabelText(/^Fecha de visita/), {
      target: { value: "2026-04-12" },
    });
    fireEvent.change(screen.getByLabelText(/^Tipo de entrada/), {
      target: { value: "1" },
    });

    const datos = new FormData(form);
    expect(datos.get("id")).toBe("9");
    expect(datos.get("nombre")).toBe("Luis");
    expect(datos.get("exposicion")).toBe("4");
    expect(datos.get("fecha")).toBe("2026-04-12");
    expect(datos.get("tipo")).toBe("1");
  });

  it("lista los boletos con visitante, exposición, tipo, fecha y visita guiada", () => {
    renderGestion();

    expect(screen.getByText("2 boletos encontrados")).toBeTruthy();
    const filas = screen.getAllByRole("row").slice(1);
    expect(filas).toHaveLength(2);
    expect(within(filas[0]).getByRole("rowheader").textContent).toBe("#9");
    expect(within(filas[0]).getByText("Luis Gómez")).toBeTruthy();
    expect(within(filas[0]).getByText("Colección permanente")).toBeTruthy();
    expect(within(filas[0]).getByText("General")).toBeTruthy();
    expect(within(filas[0]).getByText("12 de abril de 2026")).toBeTruthy();
    expect(within(filas[0]).getByText("Sí")).toBeTruthy();
    expect(within(filas[1]).getByRole("rowheader").textContent).toBe("#7");
    expect(within(filas[1]).getByText("No")).toBeTruthy();
  });

  it("muestra estado vacío con limpieza de filtros cuando hay filtros", () => {
    renderGestion({ boletos: [], hayFiltros: true });

    expect(
      screen.getByRole("heading", {
        name: "No encontramos boletos con estos filtros",
      }),
    ).toBeTruthy();
    expect(
      screen
        .getAllByRole("link", { name: "Limpiar filtros" })
        .every((enlace) => enlace.getAttribute("href") === "/admin/reservas"),
    ).toBe(true);
  });

  it("muestra estado vacío inicial sin filtros aplicados", () => {
    renderGestion({ boletos: [], hayFiltros: false });

    expect(
      screen.getByRole("heading", { name: "Aún no hay boletos registrados" }),
    ).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Limpiar filtros" })).toBeNull();
  });
});

describe("detalle de boleto del operador", () => {
  it("abre el detalle con serial, QR y datos del tour", async () => {
    const accion = vi.fn<AccionDetalle>(async () => ({
      ok: true,
      boleto: detalleConTour,
    }));
    renderGestion({ accion });

    const fila = screen.getAllByRole("row")[1];
    fireEvent.click(
      within(fila).getByRole("button", {
        name: "Ver detalle del boleto 9",
      }),
    );

    expect(
      await screen.findByRole("heading", { name: "Detalle del boleto" }),
    ).toBeTruthy();
    expect(accion).toHaveBeenCalledWith(9);
    expect(screen.getByText("Boleto #9")).toBeTruthy();
    expect(screen.getByText(detalleConTour.serial)).toBeTruthy();
    expect(screen.getByText("Sofía Vargas")).toBeTruthy();
    expect(screen.getByText(/Martes · 09:00 – 11:00/)).toBeTruthy();
    const qr = screen.getByRole("img", {
      name: `Código QR del boleto ${detalleConTour.serial}`,
    });
    expect(qr.getAttribute("src")).toBe("data:image/png;base64,QR9");

    fireEvent.click(screen.getByRole("button", { name: "Cerrar detalle" }));
    expect(screen.queryByText("Boleto #9")).toBeNull();
  });

  it("indica cuando el boleto no incluye visita guiada", async () => {
    const accion = vi.fn<AccionDetalle>(async () => ({
      ok: true,
      boleto: detalleSinTour,
    }));
    renderGestion({ accion });

    const fila = screen.getAllByRole("row")[2];
    fireEvent.click(
      within(fila).getByRole("button", {
        name: "Ver detalle del boleto 7",
      }),
    );

    expect(
      await screen.findByText("Este boleto no incluye visita guiada."),
    ).toBeTruthy();
  });

  it("muestra el error de la acción sin abrir detalle", async () => {
    const accion = vi.fn<AccionDetalle>(async () => ({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "No encontramos el boleto solicitado.",
    }));
    renderGestion({ accion });

    const fila = screen.getAllByRole("row")[1];
    fireEvent.click(
      within(fila).getByRole("button", {
        name: "Ver detalle del boleto 9",
      }),
    );

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("No encontramos el boleto solicitado.");
    expect(screen.queryByRole("heading", { name: "Detalle del boleto" })).toBeNull();
  });

  it("muestra error genérico si la acción lanza y evita doble consulta", async () => {
    let fallar: (error: Error) => void = () => {};
    const accion = vi.fn<AccionDetalle>(
      () =>
        new Promise((_resolve, reject) => {
          fallar = reject;
        }),
    );
    renderGestion({ accion });

    const fila = screen.getAllByRole("row")[1];
    const boton = within(fila).getByRole("button", {
      name: "Ver detalle del boleto 9",
    });
    fireEvent.click(boton);
    fireEvent.click(boton);

    await waitFor(() => expect(accion).toHaveBeenCalledTimes(1));
    const botonCargando = within(fila).getByRole("button", {
      name: "Ver detalle del boleto 9",
    }) as HTMLButtonElement;
    expect(botonCargando.textContent).toContain("Cargando…");
    expect(botonCargando.disabled).toBe(true);

    fallar(new Error("DATABASE_URL faltante"));
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toMatch(/No pudimos consultar el boleto/);
    expect(alerta.textContent).not.toMatch(/DATABASE_URL/);
  });
});

const boletoConTourFuturo: BoletoResumenDTO = {
  ...boletoConTour,
  visitDate: "2099-04-12",
};

const detalleConTourFuturo: BoletoDetalleAdminUI = {
  ...detalleConTour,
  visitDate: "2099-04-12",
};

const detalleConTourPasado: BoletoDetalleAdminUI = {
  ...detalleConTour,
  visitDate: "2020-04-12",
};

describe("cancelación de reserva desde el detalle del operador", () => {
  it("muestra motivos y oculta la acción cuando el boleto no es cancelable", async () => {
    const accionSinTour = vi.fn<AccionDetalle>(async () => ({
      ok: true,
      boleto: detalleSinTour,
    }));
    renderGestion({
      accion: accionSinTour,
      accionCancelar: vi.fn<AccionCancelar>(),
    });

    fireEvent.click(
      within(screen.getAllByRole("row")[2]).getByRole("button", {
        name: "Ver detalle del boleto 7",
      }),
    );

    expect(
      await screen.findByText(
        "Este boleto no corresponde a una reserva de visita guiada y no se puede cancelar.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cancelar reserva" })).toBeNull();
  });

  it("muestra el motivo de visita pasada sin permitir cancelar", async () => {
    const accionPasado = vi.fn<AccionDetalle>(async () => ({
      ok: true,
      boleto: detalleConTourPasado,
    }));
    renderGestion({
      accion: accionPasado,
      accionCancelar: vi.fn<AccionCancelar>(),
    });

    fireEvent.click(
      within(screen.getAllByRole("row")[1]).getByRole("button", {
        name: "Ver detalle del boleto 9",
      }),
    );

    expect(
      await screen.findByText(
        "Esta visita guiada ya ocurrió y no se puede cancelar.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cancelar reserva" })).toBeNull();
  });

  it("confirma la consecuencia, cancela, actualiza listado y detalle y muestra el reembolso simulado", async () => {
    const accionCancelar = vi.fn<AccionCancelar>(async () => ({
      ok: true,
      boletoId: 9,
      reembolso: {
        idTransaccion: "boleto-9-1",
        monto: 10000,
        simulado: true,
      },
    }));
    renderGestion({
      boletos: [boletoConTourFuturo],
      accion: vi.fn<AccionDetalle>(async () => ({
        ok: true,
        boleto: detalleConTourFuturo,
      })),
      accionCancelar,
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Ver detalle del boleto 9" }),
    );
    const cancelar = await screen.findByRole("button", {
      name: "Cancelar reserva",
    });
    fireEvent.click(cancelar);

    expect(
      screen.getByRole("heading", {
        name: "¿Cancelar esta reserva de visita guiada?",
      }),
    ).toBeTruthy();
    expect(
      screen.getByText(/se eliminará la reserva #9/i),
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

    fireEvent.click(screen.getByRole("button", { name: "Cancelar reserva" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmar cancelación" }),
    );

    expect(
      await screen.findByRole("heading", { name: "Reserva #9 cancelada" }),
    ).toBeTruthy();
    expect(accionCancelar).toHaveBeenCalledWith(9);
    expect(screen.getByText(/10\.000/)).toBeTruthy();
    expect(screen.getByText("boleto-9-1")).toBeTruthy();
    expect(screen.getByText(/ya no figura como activa para el guía/i)).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Detalle del boleto" })).toBeNull();
    expect(screen.queryByText("Boleto #9")).toBeNull();
    expect(screen.getByText("Sin boletos")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Aún no hay boletos registrados" }),
    ).toBeTruthy();
  });

  it("muestra el error controlado de la cancelación sin quitar el detalle ni el listado", async () => {
    const accionCancelar = vi.fn<AccionCancelar>(async () => ({
      ok: false,
      codigo: "error",
      mensaje:
        "No pudimos completar el reembolso simulado. La reserva no se canceló y se conserva intacta.",
    }));
    renderGestion({
      boletos: [boletoConTourFuturo],
      accion: vi.fn<AccionDetalle>(async () => ({
        ok: true,
        boleto: detalleConTourFuturo,
      })),
      accionCancelar,
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Ver detalle del boleto 9" }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Cancelar reserva" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmar cancelación" }),
    );

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toMatch(/no se canceló y se conserva intacta/);
    expect(screen.getByText("Boleto #9")).toBeTruthy();
    expect(screen.getByText("1 boleto encontrado")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Reserva #9 cancelada" })).toBeNull();
  });

  it("muestra error genérico si la acción de cancelar lanza sin filtrar detalles", async () => {
    const accionCancelar = vi.fn<AccionCancelar>(async () => {
      throw new Error("DATABASE_URL faltante");
    });
    renderGestion({
      boletos: [boletoConTourFuturo],
      accion: vi.fn<AccionDetalle>(async () => ({
        ok: true,
        boleto: detalleConTourFuturo,
      })),
      accionCancelar,
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Ver detalle del boleto 9" }),
    );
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
    let resolver: (r: ResultadoCancelarReservaOperadorUI) => void = () => {};
    const accionCancelar = vi.fn<AccionCancelar>(
      () =>
        new Promise<ResultadoCancelarReservaOperadorUI>((resolve) => {
          resolver = resolve;
        }),
    );
    renderGestion({
      boletos: [boletoConTourFuturo],
      accion: vi.fn<AccionDetalle>(async () => ({
        ok: true,
        boleto: detalleConTourFuturo,
      })),
      accionCancelar,
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Ver detalle del boleto 9" }),
    );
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

    resolver({
      ok: true,
      boletoId: 9,
      reembolso: { idTransaccion: "boleto-9-1", monto: 10000, simulado: true },
    });
    expect(
      await screen.findByRole("heading", { name: "Reserva #9 cancelada" }),
    ).toBeTruthy();
    expect(accionCancelar).toHaveBeenCalledTimes(1);
  });
});
