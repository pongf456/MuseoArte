"use client"

import { createContext, useContext, type ReactNode } from "react"
import { useSearchParams } from "next/navigation"
import {
  resolveAdminRole,
  type AdminRole,
} from "@/lib/admin/navigation"

type AdminSessionValue = {
  role: AdminRole | null
  /** Valor crudo de `?rol=` en desarrollo; null en producción. */
  roleParam: string | null
  isDevelopment: boolean
}

const AdminSessionContext = createContext<AdminSessionValue | null>(null)

// shortcut: rol tomado de ?rol= solo en desarrollo; sustituir por sesión JWT en US-008/US-009.
function AdminSessionProvider({ children }: { children: ReactNode }) {
  const searchParams = useSearchParams()
  const isDevelopment = process.env.NODE_ENV !== "production"
  const roleParam = isDevelopment ? searchParams.get("rol") : null
  const role = resolveAdminRole(roleParam, isDevelopment)

  return (
    <AdminSessionContext.Provider value={{ role, roleParam, isDevelopment }}>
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
