import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type {
  DatosGestionGuiasDTO,
  GuiaDTO,
} from "@/modules/guias/application"
import { GestionGuias } from "./gestion-guias"
import type {
  ResultadoAsignacionIdiomasUI,
  ResultadoRegistroGuiaUI,
} from "./tipos"

const accionRegistrarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoRegistroGuiaUI>>()
const accionAsignarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoAsignacionIdiomasUI>>()

const idiomas = [
  { id: 1, tag: "en" },
  { id: 2, tag: "es" },
]

const candidatos = [
  {
    id: 2,
    email: "guia@museoarte.local",
    fullName: "Sofía Vargas Mendoza",
  },
  {
    id: 5,
    email: "otro@museoarte.local",
    fullName: "Mateo Ríos",
  },
]

const guiaSofia: GuiaDTO = {
  id: 4,
  userId: 2,
  names: "Sofía",
  surnames: "Vargas",
  usuarioEmail: "guia@museoarte.local",
  usuarioNombre: "Sofía Vargas Mendoza",
  idiomas: [{ id: 2, tag: "es" }],
}

function datos(
  cambios: Partial<DatosGestionGuiasDTO> = {},
): DatosGestionGuiasDTO {
  return {
    guias: [],
    usuariosCandidatos: candidatos,
    idiomas,
    ...cambios,
  }
}

function renderGestion(datosIniciales: DatosGestionGuiasDTO = datos()) {
  return render(
    <GestionGuias
      datosIniciales={datosIniciales}
      accionRegistrar={accionRegistrarMock}
      accionAsignarIdiomas={accionAsignarMock}
    />,
  )
}

function seleccionarUsuario(nombre: RegExp) {
  fireEvent.click(screen.getByRole("radio", { name: nombre }))
}

describe("gestión de guías", () => {
  beforeEach(() => {
    accionRegistrarMock.mockReset()
    accionAsignarMock.mockReset()
  })

  it("muestra estados vacíos sin guías ni usuarios candidatos", () => {
    renderGestion(datos({ usuariosCandidatos: [] }))

    expect(screen.getByText("Aún no hay guías registrados")).toBeTruthy()
    expect(screen.getByText("No hay usuarios candidatos")).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: "Registrar guía" }),
    ).toBeNull()
  })

  it("lista guías con correo e idiomas y ofrece candidatos activos", () => {
    renderGestion(datos({ guias: [guiaSofia] }))

    expect(screen.getByText("Sofía Vargas")).toBeTruthy()
    expect(screen.getAllByText("guia@museoarte.local").length).toBeGreaterThan(
      0,
    )
    const idiomasAsignados = screen.getByRole("list", {
      name: "Idiomas asignados a Sofía Vargas",
    })
    expect(within(idiomasAsignados).getByText("Español")).toBeTruthy()

    expect(
      screen.getByRole("radio", { name: /Sofía Vargas Mendoza/ }),
    ).toBeTruthy()
    expect(
      screen.getByRole("radio", { name: /Mateo Ríos/ }),
    ).toBeTruthy()
  })

  it("valida usuario, nombres y apellidos sin llamar a la acción", async () => {
    renderGestion()

    fireEvent.click(screen.getByRole("button", { name: "Registrar guía" }))

    expect(
      await screen.findByText("Selecciona un usuario activo que no tenga guía"),
    ).toBeTruthy()
    expect(screen.getByText("Ingresa los nombres del guía")).toBeTruthy()
    expect(screen.getByText("Ingresa los apellidos del guía")).toBeTruthy()
    expect(accionRegistrarMock).not.toHaveBeenCalled()
  })

  it("registra un guía válido, muestra éxito y actualiza listado y candidatos", async () => {
    const nuevoGuia: GuiaDTO = {
      id: 9,
      userId: 2,
      names: "Sofía",
      surnames: "Vargas Mendoza",
      usuarioEmail: "guia@museoarte.local",
      usuarioNombre: "Sofía Vargas Mendoza",
      idiomas: [],
    }
    accionRegistrarMock.mockResolvedValue({ ok: true, guia: nuevoGuia })
    renderGestion()

    seleccionarUsuario(/Sofía Vargas Mendoza/)
    fireEvent.change(screen.getByLabelText(/Nombres/), {
      target: { value: "Sofía" },
    })
    fireEvent.change(screen.getByLabelText(/Apellidos/), {
      target: { value: "Vargas Mendoza" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Registrar guía" }))

    const estado = await screen.findByRole("status")
    expect(estado.textContent).toContain(
      "Se registró a Sofía Vargas Mendoza como guía",
    )
    expect(accionRegistrarMock).toHaveBeenCalledWith({
      userId: 2,
      names: "Sofía",
      surnames: "Vargas Mendoza",
    })
    expect(screen.getAllByText("Sofía Vargas Mendoza").length).toBeGreaterThan(
      0,
    )
    expect(screen.getByText("Sin idiomas asignados")).toBeTruthy()
    expect(
      screen.queryByRole("radio", { name: /Sofía Vargas Mendoza/ }),
    ).toBeNull()
    expect(
      screen
        .getByRole("radio", { name: /Mateo Ríos/ })
        .getAttribute("aria-checked"),
    ).toBe("false")
    expect(
      (screen.getByLabelText(/Nombres/) as HTMLInputElement).value,
    ).toBe("")
  })

  it("muestra el error de negocio si el usuario ya es guía", async () => {
    accionRegistrarMock.mockResolvedValue({
      ok: false,
      codigo: "usuario_ya_es_guia",
      mensaje: "El usuario seleccionado ya está registrado como guía.",
    })
    renderGestion()

    seleccionarUsuario(/Sofía Vargas Mendoza/)
    fireEvent.change(screen.getByLabelText(/Nombres/), {
      target: { value: "Sofía" },
    })
    fireEvent.change(screen.getByLabelText(/Apellidos/), {
      target: { value: "Vargas" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Registrar guía" }))

    expect(await screen.findByRole("alert")).toBeTruthy()
    expect(
      screen.getByText(
        "El usuario seleccionado ya está registrado como guía.",
      ),
    ).toBeTruthy()
    expect(screen.getByText("Aún no hay guías registrados")).toBeTruthy()
  })

  it("deshabilita el envío mientras el registro está pendiente", async () => {
    let resolver: (valor: ResultadoRegistroGuiaUI) => void = () => {}
    accionRegistrarMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        }),
    )
    renderGestion()

    seleccionarUsuario(/Sofía Vargas Mendoza/)
    fireEvent.change(screen.getByLabelText(/Nombres/), {
      target: { value: "Sofía" },
    })
    fireEvent.change(screen.getByLabelText(/Apellidos/), {
      target: { value: "Vargas" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Registrar guía" }))

    const boton = await screen.findByRole("button", {
      name: "Registrando…",
    })
    expect(boton.hasAttribute("disabled")).toBe(true)
    fireEvent.click(boton)
    expect(accionRegistrarMock).toHaveBeenCalledTimes(1)

    await act(async () => {
      resolver({
        ok: true,
        guia: {
          ...guiaSofia,
          id: 10,
          surnames: "Vargas",
          idiomas: [],
        },
      })
    })

    const botonFinal = await screen.findByRole("button", {
      name: "Registrar guía",
    })
    expect(botonFinal.hasAttribute("disabled")).toBe(false)
  })

  it("asigna varios idiomas sin duplicarlos y actualiza la ficha", async () => {
    const guiaSinIdiomas: GuiaDTO = { ...guiaSofia, idiomas: [] }
    const guiaActualizada: GuiaDTO = {
      ...guiaSofia,
      idiomas: [
        { id: 1, tag: "en" },
        { id: 2, tag: "es" },
      ],
    }
    accionAsignarMock.mockResolvedValue({
      ok: true,
      guia: guiaActualizada,
    })
    renderGestion(datos({ guias: [guiaSinIdiomas] }))

    fireEvent.click(screen.getByRole("checkbox", { name: "Inglés" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Español" }))
    fireEvent.click(screen.getByRole("button", { name: "Asignar idiomas" }))

    expect(await screen.findByRole("status")).toBeTruthy()
    expect(accionAsignarMock).toHaveBeenCalledWith({
      guideId: 4,
      languageIds: [1, 2],
    })
    const asignados = screen.getByRole("list", {
      name: "Idiomas asignados a Sofía Vargas",
    })
    expect(within(asignados).getByText("Inglés")).toBeTruthy()
    expect(within(asignados).getByText("Español")).toBeTruthy()
    expect(
      screen.getByText("Ya tiene todos los idiomas del catálogo asignados."),
    ).toBeTruthy()
    expect(
      screen.queryByRole("checkbox", { name: "Inglés" }),
    ).toBeNull()
  })

  it("exige seleccionar al menos un idioma antes de asignar", async () => {
    renderGestion(datos({ guias: [guiaSofia] }))

    fireEvent.click(screen.getByRole("button", { name: "Asignar idiomas" }))

    expect(
      await screen.findByText("Selecciona al menos un idioma para asignar."),
    ).toBeTruthy()
    expect(accionAsignarMock).not.toHaveBeenCalled()
  })

  it("muestra el error del servidor al fallar la asignación de idiomas", async () => {
    accionAsignarMock.mockResolvedValue({
      ok: false,
      codigo: "error",
      mensaje: "No se pudieron asignar los idiomas. Inténtalo de nuevo.",
    })
    renderGestion(datos({ guias: [guiaSofia] }))

    fireEvent.click(screen.getByRole("checkbox", { name: "Inglés" }))
    fireEvent.click(screen.getByRole("button", { name: "Asignar idiomas" }))

    expect(await screen.findByRole("alert")).toBeTruthy()
    expect(
      screen.getByText(
        "No se pudieron asignar los idiomas. Inténtalo de nuevo.",
      ),
    ).toBeTruthy()
  })
})
