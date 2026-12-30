import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type {
  BloqueTrabajoDTO,
  DatosBloquesTrabajoDTO,
} from "@/modules/guias/application"
import { GestionMiHorario } from "./gestion-mi-horario"
import type { ResultadoSeleccionBloquesTrabajoUI } from "./tipos"

const accionMock =
  vi.fn<(datos: unknown) => Promise<ResultadoSeleccionBloquesTrabajoUI>>()

const guia = { id: 4, names: "Sofía", surnames: "Vargas" }

function crearBloques(): BloqueTrabajoDTO[] {
  return [
    {
      horario: { id: 8, day: 1, startTime: "14:00", endTime: "16:00" },
      seleccionado: false,
      maxCapacity: null,
      tourId: null,
    },
    {
      horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
      seleccionado: true,
      maxCapacity: 12,
      tourId: 12,
    },
  ]
}

function datos(
  cambios: Partial<DatosBloquesTrabajoDTO> = {},
): DatosBloquesTrabajoDTO {
  return { guia, bloques: crearBloques(), ...cambios }
}

function renderGestion(datosIniciales: DatosBloquesTrabajoDTO = datos()) {
  return render(
    <GestionMiHorario
      datosIniciales={datosIniciales}
      accionSeleccionar={accionMock}
    />,
  )
}

function seleccionarBloque(nombre: RegExp) {
  fireEvent.click(screen.getByRole("checkbox", { name: nombre }))
}

function llenarCupo(etiqueta: RegExp, valor: string) {
  fireEvent.change(screen.getByLabelText(etiqueta), {
    target: { value: valor },
  })
}

describe("gestión de mi horario", () => {
  beforeEach(() => {
    accionMock.mockReset()
  })

  it("muestra aviso claro si el usuario guía no está vinculado", () => {
    renderGestion(datos({ guia: null }))

    expect(
      screen.getByText("Tu usuario no está registrado como guía"),
    ).toBeTruthy()
    expect(screen.getByText(/\/admin\/guias/)).toBeTruthy()
    expect(screen.queryByRole("checkbox")).toBeNull()
    expect(
      screen.queryByRole("button", { name: "Guardar bloques seleccionados" }),
    ).toBeNull()
  })

  it("muestra estado vacío sin bloques definidos", () => {
    renderGestion(datos({ bloques: [] }))

    expect(
      screen.getByText("Aún no hay bloques de trabajo definidos"),
    ).toBeTruthy()
    expect(screen.getByText(/\/admin\/horarios/)).toBeTruthy()
  })

  it("muestra todos seleccionados sin permitir nuevo envío", () => {
    renderGestion(
      datos({
        bloques: crearBloques().map((bloque) => ({
          ...bloque,
          seleccionado: true,
          maxCapacity: 10,
          tourId: 1,
        })),
      }),
    )

    expect(
      screen.getByText("Ya seleccionaste todos los bloques disponibles."),
    ).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: "Guardar bloques seleccionados" }),
    ).toBeNull()
    expect(
      screen.queryByRole("checkbox", { name: /^Seleccionar / }),
    ).toBeNull()
  })

  it("lista todos los disponibles con estado sin seleccionar cuando no hay seleccionados", () => {
    renderGestion(
      datos({
        bloques: crearBloques().map((bloque) => ({
          ...bloque,
          seleccionado: false,
          maxCapacity: null,
          tourId: null,
        })),
      }),
    )

    expect(screen.getAllByText("Sin seleccionar")).toHaveLength(2)
    expect(screen.queryByText("Seleccionado")).toBeNull()
    expect(
      screen.getAllByRole("checkbox", { name: /^Seleccionar / }),
    ).toHaveLength(2)
    expect(screen.getByText("0 de 2 bloques seleccionados")).toBeTruthy()
  })

  it("filtra los bloques por día", () => {
    renderGestion()

    fireEvent.change(screen.getByLabelText("Día"), {
      target: { value: "2" },
    })

    const items = screen.getAllByRole("listitem")
    expect(items).toHaveLength(1)
    expect(within(items[0]).getByText("Martes")).toBeTruthy()
    expect(screen.getByText(/Mostrando 1 de 2/)).toBeTruthy()

    fireEvent.change(screen.getByLabelText("Día"), {
      target: { value: "todos" },
    })
    expect(screen.getAllByRole("listitem")).toHaveLength(2)
  })

  it("filtra solo los bloques seleccionados por el guía", () => {
    renderGestion()

    fireEvent.click(
      screen.getByRole("checkbox", { name: "Solo mis bloques seleccionados" }),
    )

    const items = screen.getAllByRole("listitem")
    expect(items).toHaveLength(1)
    expect(within(items[0]).getByText("Martes")).toBeTruthy()
    expect(within(items[0]).getByText("Seleccionado")).toBeTruthy()
    expect(
      screen.queryByRole("checkbox", { name: /^Seleccionar / }),
    ).toBeNull()
    expect(screen.getByText("1 de 2 bloques seleccionados · Mostrando 1 de 2")).toBeTruthy()
  })

  it("muestra estado vacío específico cuando el filtro de día no devuelve bloques y permite limpiar", () => {
    renderGestion()

    fireEvent.change(screen.getByLabelText("Día"), {
      target: { value: "5" },
    })

    expect(
      screen.getByText("No hay bloques de trabajo para los filtros seleccionados"),
    ).toBeTruthy()
    expect(screen.queryAllByRole("listitem")).toHaveLength(0)

    fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }))
    expect(screen.getAllByRole("listitem")).toHaveLength(2)
  })

  it("muestra estado vacío cuando se filtran los seleccionados y aún no hay ninguno", () => {
    renderGestion(
      datos({
        bloques: crearBloques().map((bloque) => ({
          ...bloque,
          seleccionado: false,
          maxCapacity: null,
          tourId: null,
        })),
      }),
    )

    fireEvent.click(
      screen.getByRole("checkbox", { name: "Solo mis bloques seleccionados" }),
    )

    expect(
      screen.getByText("Aún no tienes bloques de trabajo seleccionados"),
    ).toBeTruthy()
    expect(screen.queryAllByRole("listitem")).toHaveLength(0)
  })

  it("lista bloques ordenados y marca los seleccionados con su cupo", () => {
    renderGestion()

    const items = screen.getAllByRole("listitem")
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText("Lunes")).toBeTruthy()
    expect(within(items[0]).getByText("14:00 – 16:00")).toBeTruthy()
    expect(within(items[0]).getByText("Seleccionar bloque")).toBeTruthy()
    expect(within(items[1]).getByText("Martes")).toBeTruthy()
    expect(within(items[1]).getByText("Seleccionado")).toBeTruthy()
    expect(within(items[1]).getByText("12")).toBeTruthy()
    expect(
      screen.getByText("1 de 2 bloques seleccionados"),
    ).toBeTruthy()
  })

  it("exige seleccionar al menos un bloque antes de llamar a la acción", async () => {
    renderGestion()

    fireEvent.click(
      screen.getByRole("button", { name: "Guardar bloques seleccionados" }),
    )

    expect(
      await screen.findByText("Selecciona al menos un bloque de trabajo"),
    ).toBeTruthy()
    expect(accionMock).not.toHaveBeenCalled()
  })

  it("valida cupo vacío, cero y decimal por campo sin llamar a la acción", async () => {
    renderGestion()
    seleccionarBloque(/Seleccionar Lunes de 14:00 a 16:00/)

    fireEvent.click(
      screen.getByRole("button", { name: "Guardar bloques seleccionados" }),
    )
    expect(
      await screen.findByText(
        "El cupo máximo debe ser un número entero mayor que cero",
      ),
    ).toBeTruthy()
    expect(accionMock).not.toHaveBeenCalled()

    for (const valor of ["0", "1.5"]) {
      llenarCupo(/Cupo máximo para Lunes de 14:00 a 16:00/, valor)
      fireEvent.click(
        screen.getByRole("button", { name: "Guardar bloques seleccionados" }),
      )
      expect(
        await screen.findByText(
          "El cupo máximo debe ser un número entero mayor que cero",
        ),
      ).toBeTruthy()
    }
    expect(accionMock).not.toHaveBeenCalled()
  })

  it("selecciona un bloque válido, muestra éxito y actualiza el listado", async () => {
    accionMock.mockResolvedValue({
      ok: true,
      bloques: [
        {
          horario: { id: 8, day: 1, startTime: "14:00", endTime: "16:00" },
          seleccionado: true,
          maxCapacity: 15,
          tourId: 30,
        },
      ],
    })
    renderGestion()

    seleccionarBloque(/Seleccionar Lunes de 14:00 a 16:00/)
    llenarCupo(/Cupo máximo para Lunes de 14:00 a 16:00/, "15")
    fireEvent.click(
      screen.getByRole("button", { name: "Guardar bloques seleccionados" }),
    )

    const estado = await screen.findByRole("status")
    expect(estado.textContent).toContain("Lunes de 14:00 a 16:00")
    expect(estado.textContent).toContain("15")
    expect(accionMock).toHaveBeenCalledWith({
      bloques: [{ scheduleId: 8, maxCapacity: 15 }],
    })
    expect(
      screen.queryByRole("checkbox", { name: /^Seleccionar / }),
    ).toBeNull()
    expect(
      screen.getByText("Ya seleccionaste todos los bloques disponibles."),
    ).toBeTruthy()
    expect(screen.getByText("15")).toBeTruthy()
  })

  it("selecciona varios bloques y reporta la cantidad", async () => {
    const bloques = crearBloques().map((bloque) => ({
      ...bloque,
      seleccionado: false,
      maxCapacity: null,
      tourId: null,
    }))
    accionMock.mockResolvedValue({
      ok: true,
      bloques: [
        {
          horario: { id: 8, day: 1, startTime: "14:00", endTime: "16:00" },
          seleccionado: true,
          maxCapacity: 10,
          tourId: 30,
        },
        {
          horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
          seleccionado: true,
          maxCapacity: 20,
          tourId: 31,
        },
      ],
    })
    renderGestion(datos({ bloques }))

    seleccionarBloque(/Seleccionar Lunes de 14:00 a 16:00/)
    llenarCupo(/Cupo máximo para Lunes de 14:00 a 16:00/, "10")
    seleccionarBloque(/Seleccionar Martes de 09:00 a 11:00/)
    llenarCupo(/Cupo máximo para Martes de 09:00 a 11:00/, "20")
    fireEvent.click(
      screen.getByRole("button", { name: "Guardar bloques seleccionados" }),
    )

    const estado = await screen.findByRole("status")
    expect(estado.textContent).toBe("Seleccionaste 2 bloques de trabajo.")
    expect(accionMock).toHaveBeenCalledWith({
      bloques: [
        { scheduleId: 8, maxCapacity: 10 },
        { scheduleId: 7, maxCapacity: 20 },
      ],
    })
  })

  it("muestra error de duplicado sin modificar el listado", async () => {
    accionMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje:
        "Ya seleccionaste este bloque de trabajo. Elige otro bloque disponible.",
    })
    renderGestion()

    seleccionarBloque(/Seleccionar Lunes de 14:00 a 16:00/)
    llenarCupo(/Cupo máximo para Lunes de 14:00 a 16:00/, "10")
    fireEvent.click(
      screen.getByRole("button", { name: "Guardar bloques seleccionados" }),
    )

    expect(await screen.findByRole("alert")).toBeTruthy()
    expect(
      screen.getByText(
        "Ya seleccionaste este bloque de trabajo. Elige otro bloque disponible.",
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole("checkbox", {
        name: /Seleccionar Lunes de 14:00 a 16:00/,
      }),
    ).toBeTruthy()
  })

  it("muestra errores de validación por campo devueltos por el servidor", async () => {
    accionMock.mockResolvedValue({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los bloques y cupos seleccionados.",
      errores: { cupos: { "8": "Cupo inválido desde el servidor" } },
    })
    renderGestion()

    seleccionarBloque(/Seleccionar Lunes de 14:00 a 16:00/)
    llenarCupo(/Cupo máximo para Lunes de 14:00 a 16:00/, "10")
    fireEvent.click(
      screen.getByRole("button", { name: "Guardar bloques seleccionados" }),
    )

    expect(
      await screen.findByText("Revisa los bloques y cupos seleccionados."),
    ).toBeTruthy()
    expect(
      await screen.findByText("Cupo inválido desde el servidor"),
    ).toBeTruthy()
  })

  it("deshabilita el envío mientras la petición está pendiente", async () => {
    let resolver: (valor: ResultadoSeleccionBloquesTrabajoUI) => void = () => {}
    accionMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        }),
    )
    renderGestion(
      datos({
        bloques: crearBloques().map((bloque) => ({
          ...bloque,
          seleccionado: false,
          maxCapacity: null,
          tourId: null,
        })),
      }),
    )

    seleccionarBloque(/Seleccionar Lunes de 14:00 a 16:00/)
    llenarCupo(/Cupo máximo para Lunes de 14:00 a 16:00/, "10")
    fireEvent.click(
      screen.getByRole("button", { name: "Guardar bloques seleccionados" }),
    )

    const boton = await screen.findByRole("button", { name: "Guardando…" })
    expect(boton.hasAttribute("disabled")).toBe(true)
    const checkbox = screen.getByRole("checkbox", {
      name: /Seleccionar Lunes de 14:00 a 16:00/,
    })
    expect(checkbox.hasAttribute("disabled") || checkbox.getAttribute("aria-disabled") === "true").toBe(true)

    await act(async () => {
      resolver({
        ok: true,
        bloques: [
          {
            horario: { id: 8, day: 1, startTime: "14:00", endTime: "16:00" },
            seleccionado: true,
            maxCapacity: 10,
            tourId: 30,
          },
        ],
      })
    })

    const botonFinal = await screen.findByRole("button", {
      name: "Guardar bloques seleccionados",
    })
    expect(botonFinal.hasAttribute("disabled")).toBe(false)
    expect(accionMock).toHaveBeenCalledTimes(1)
  })
})
