import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type {
  DatosGestionVisitasGuiadasDTO,
  VisitaGuiadaDTO,
} from "@/modules/guias/application"
import { GestionVisitasGuiadas } from "./gestion-visitas-guiadas"
import type { ResultadoProgramarVisitaGuiadaUI } from "./tipos"

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
    [key: string]: unknown
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

const accionMock =
  vi.fn<(datos: unknown) => Promise<ResultadoProgramarVisitaGuiadaUI>>()

const guias = [
  { id: 4, names: "Sofía", surnames: "Vargas" },
  { id: 5, names: "Luis", surnames: "Álvarez" },
]

const horarios = [
  { id: 7, day: 2 as const, startTime: "09:00", endTime: "11:00" },
  { id: 8, day: 1 as const, startTime: "14:00", endTime: "16:00" },
]

const visitas: VisitaGuiadaDTO[] = [
  {
    id: 2,
    guideId: 4,
    scheduleId: 8,
    maxCapacity: 10,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: { id: 8, day: 1, startTime: "14:00", endTime: "16:00" },
  },
  {
    id: 1,
    guideId: 4,
    scheduleId: 7,
    maxCapacity: 15,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: { id: 7, day: 1, startTime: "09:00", endTime: "11:00" },
  },
]

function datos(
  cambios: Partial<DatosGestionVisitasGuiadasDTO> = {},
): DatosGestionVisitasGuiadasDTO {
  return {
    visitas: [],
    guias,
    horarios,
    ...cambios,
  }
}

function renderGestion(datosIniciales: DatosGestionVisitasGuiadasDTO = datos()) {
  return render(
    <GestionVisitasGuiadas
      datosIniciales={datosIniciales}
      accionProgramar={accionMock}
    />,
  )
}

function seleccionarOpcion(
  etiquetaSelect: RegExp,
  etiquetaOpcion: RegExp,
) {
  fireEvent.click(screen.getByRole("combobox", { name: etiquetaSelect }))
  return screen.findByRole("option", { name: etiquetaOpcion }).then((opcion) => {
    fireEvent.click(opcion)
  })
}

function llenarFormulario(maxCapacity: string) {
  fireEvent.change(screen.getByLabelText(/Cupo máximo/), {
    target: { value: maxCapacity },
  })
}

describe("gestión de visitas guiadas", () => {
  beforeEach(() => {
    accionMock.mockReset()
  })

  it("muestra estados vacíos de catálogos con enlaces a guías y horarios", () => {
    renderGestion(datos({ guias: [], horarios: [] }))

    expect(
      screen.getByText("Faltan datos para programar visitas"),
    ).toBeTruthy()
    expect(
      screen.getByRole("link", { name: "Registrar guías" }).getAttribute("href"),
    ).toBe("/admin/guias")
    expect(
      screen
        .getByRole("link", { name: "Registrar horarios" })
        .getAttribute("href"),
    ).toBe("/admin/horarios")
    expect(
      screen.queryByRole("button", { name: "Programar visita guiada" }),
    ).toBeNull()
    expect(screen.getByText("Aún no hay visitas programadas")).toBeTruthy()
  })

  it("muestra solo el enlace faltante cuando no hay horarios", () => {
    renderGestion(datos({ horarios: [] }))

    expect(screen.queryByRole("link", { name: "Registrar guías" })).toBeNull()
    expect(
      screen.getByRole("link", { name: "Registrar horarios" }),
    ).toBeTruthy()
  })

  it("lista visitas ordenadas por día, hora y guía con datos legibles", () => {
    renderGestion(datos({ visitas }))

    const filas = screen.getAllByRole("row").slice(1)
    expect(filas).toHaveLength(2)
    expect(within(filas[0]).getByRole("rowheader").textContent).toBe(
      "Sofía Vargas",
    )
    expect(within(filas[0]).getByText("Lunes")).toBeTruthy()
    expect(within(filas[0]).getByText("09:00 – 11:00")).toBeTruthy()
    expect(within(filas[0]).getByText("15")).toBeTruthy()
    expect(within(filas[1]).getByText("14:00 – 16:00")).toBeTruthy()
    expect(within(filas[1]).getByText("10")).toBeTruthy()
  })

  it("valida selects vacíos y cupo no entero sin llamar a la acción", async () => {
    renderGestion()
    llenarFormulario("1.5")
    fireEvent.click(
      screen.getByRole("button", { name: "Programar visita guiada" }),
    )

    expect(
      await screen.findByText("Selecciona un guía registrado"),
    ).toBeTruthy()
    expect(
      screen.getByText("Selecciona un horario existente"),
    ).toBeTruthy()
    expect(
      screen.getByText(
        "El cupo máximo debe ser un número entero mayor que cero",
      ),
    ).toBeTruthy()
    expect(accionMock).not.toHaveBeenCalled()
  })

  it("rechaza cupo cero por campo", async () => {
    renderGestion()
    await seleccionarOpcion(/Guía/, /Sofía Vargas/)
    await seleccionarOpcion(/Horario/, /Martes de 09:00 a 11:00/)
    llenarFormulario("0")
    fireEvent.click(
      screen.getByRole("button", { name: "Programar visita guiada" }),
    )

    expect(
      await screen.findByText(
        "El cupo máximo debe ser un número entero mayor que cero",
      ),
    ).toBeTruthy()
    expect(accionMock).not.toHaveBeenCalled()
  })

  it("programa una visita válida, muestra éxito y actualiza el listado", async () => {
    accionMock.mockResolvedValue({
      ok: true,
      visita: {
        id: 20,
        guideId: 4,
        scheduleId: 7,
        maxCapacity: 20,
        guia: { id: 4, names: "Sofía", surnames: "Vargas" },
        horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
      },
    })
    renderGestion()

    await seleccionarOpcion(/Guía/, /Sofía Vargas/)
    await seleccionarOpcion(/Horario/, /Martes de 09:00 a 11:00/)
    llenarFormulario("20")
    fireEvent.click(
      screen.getByRole("button", { name: "Programar visita guiada" }),
    )

    const estado = await screen.findByRole("status")
    expect(estado.textContent).toContain("Se programó la visita de Sofía Vargas")
    expect(estado.textContent).toContain("martes")
    expect(estado.textContent).toContain("20")
    expect(accionMock).toHaveBeenCalledWith({
      guideId: 4,
      scheduleId: 7,
      maxCapacity: 20,
    })

    const fila = screen.getByRole("rowheader", { name: "Sofía Vargas" })
      .closest("tr") as HTMLTableRowElement
    expect(fila).toBeTruthy()
    expect(within(fila).getByText("Martes")).toBeTruthy()
    expect(within(fila).getByText("09:00 – 11:00")).toBeTruthy()
    expect(
      (screen.getByLabelText(/Cupo máximo/) as HTMLInputElement).value,
    ).toBe("")
  })

  it("muestra el error de negocio de duplicado sin agregar filas", async () => {
    accionMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje:
        "El guía ya tiene una visita programada en ese horario. Elige otro horario o guía.",
    })
    renderGestion()

    await seleccionarOpcion(/Guía/, /Sofía Vargas/)
    await seleccionarOpcion(/Horario/, /Martes de 09:00 a 11:00/)
    llenarFormulario("20")
    fireEvent.click(
      screen.getByRole("button", { name: "Programar visita guiada" }),
    )

    expect(await screen.findByRole("alert")).toBeTruthy()
    expect(
      screen.getByText(
        "El guía ya tiene una visita programada en ese horario. Elige otro horario o guía.",
      ),
    ).toBeTruthy()
    expect(screen.queryByRole("table")).toBeNull()
  })

  it("deshabilita el envío mientras la petición está pendiente", async () => {
    let resolver: (valor: ResultadoProgramarVisitaGuiadaUI) => void = () => {}
    accionMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        }),
    )
    renderGestion()

    await seleccionarOpcion(/Guía/, /Sofía Vargas/)
    await seleccionarOpcion(/Horario/, /Martes de 09:00 a 11:00/)
    llenarFormulario("20")
    fireEvent.click(
      screen.getByRole("button", { name: "Programar visita guiada" }),
    )

    const boton = await screen.findByRole("button", { name: "Programando…" })
    expect(boton.hasAttribute("disabled")).toBe(true)

    await act(async () => {
      resolver({
        ok: true,
        visita: {
          id: 21,
          guideId: 4,
          scheduleId: 7,
          maxCapacity: 20,
          guia: { id: 4, names: "Sofía", surnames: "Vargas" },
          horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
        },
      })
    })

    const botonFinal = await screen.findByRole("button", {
      name: "Programar visita guiada",
    })
    expect(botonFinal.hasAttribute("disabled")).toBe(false)
    expect(accionMock).toHaveBeenCalledTimes(1)
  })

  it("muestra errores de validación devueltos por el servidor", async () => {
    accionMock.mockResolvedValue({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los datos de la visita guiada.",
      errores: { maxCapacity: "Cupo inválido desde el servidor" },
    })
    renderGestion()

    await seleccionarOpcion(/Guía/, /Sofía Vargas/)
    await seleccionarOpcion(/Horario/, /Martes de 09:00 a 11:00/)
    llenarFormulario("20")
    fireEvent.click(
      screen.getByRole("button", { name: "Programar visita guiada" }),
    )

    expect(
      await screen.findByText("Revisa los datos de la visita guiada."),
    ).toBeTruthy()
    expect(
      await screen.findByText("Cupo inválido desde el servidor"),
    ).toBeTruthy()
    expect(screen.getAllByRole("alert").length).toBeGreaterThanOrEqual(2)
  })
})
