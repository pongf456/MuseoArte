"use server"

import { redirect } from "next/navigation"
import { cerrarSesion, requerirSesion } from "@/modules/identidad"

export async function cerrarSesionAction(): Promise<void> {
  // Sin sesión igual se limpia la cookie y se vuelve al login.
  try {
    await requerirSesion()
  } catch {
    // La sesión ya no es válida; continuar con el cierre.
  }

  await cerrarSesion()
  redirect("/admin/login")
}
