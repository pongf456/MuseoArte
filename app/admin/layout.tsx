import { Suspense } from "react"
import { AdminLoading } from "@/components/admin/admin-loading"
import { AdminSessionProvider } from "@/components/admin/admin-session"
import { AdminShell } from "@/components/admin/admin-shell"

export const metadata = {
  title: "Backoffice",
}

export default function AdminLayout({
  children,
}: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminSessionProvider>
        <AdminShell>{children}</AdminShell>
      </AdminSessionProvider>
    </Suspense>
  )
}
