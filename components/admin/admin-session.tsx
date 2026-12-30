"use client"

import { createContext, useContext, type ReactNode } from "react"
import type { AdminRole } from "@/lib/admin/navigation"

export type UsuarioAdmin = {
  id: number
  email: string
  fullName: string
}

type AdminSessionValue = {
  usuario: UsuarioAdmin
  roles: AdminRole[]
}

const AdminSessionContext = createContext<AdminSessionValue | null>(null)

function AdminSessionProvider({
  usuario,
  roles,
  children,
}: AdminSessionValue & { children: ReactNode }) {
  return (
    <AdminSessionContext.Provider value={{ usuario, roles }}>
      {children}
    </AdminSessionContext.Provider>
  )
}

function useAdminSession(): AdminSessionValue {
  const value = useContext(AdminSessionContext)
  if (!value) {
    throw new Error("useAdminSession debe usarse dentro de AdminSessionProvider")
  }
  return value
}

export { AdminSessionProvider, useAdminSession }
