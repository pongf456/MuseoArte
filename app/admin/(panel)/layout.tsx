import { Suspense, type ReactNode } from "react"
import { redirect } from "next/navigation"
import { AdminLoading } from "@/components/admin/admin-loading"
import { AdminSessionProvider } from "@/components/admin/admin-session"
import { AdminShell } from "@/components/admin/admin-shell"
import { isAdminRole } from "@/lib/admin/navigation"
import { obtenerSesionActual } from "@/modules/identidad"

export const metadata = {
  title: "Backoffice",
}

async function SesionAdmin({ children }: { children: ReactNode }) {
  const sesion = await obtenerSesionActual()
  if (!sesion) redirect("/admin/login")

  const roles = sesion.roles.filter(isAdminRole)
  return (
    <AdminSessionProvider
      usuario={{
        id: sesion.id,
        email: sesion.email,
        fullName: sesion.fullName,
      }}
      roles={roles}
    >
      <AdminShell>{children}</AdminShell>
    </AdminSessionProvider>
  )
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <SesionAdmin>{children}</SesionAdmin>
    </Suspense>
  )
}
