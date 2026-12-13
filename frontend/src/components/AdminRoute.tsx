import { ProtectedRoute } from "@/components/ProtectedRoute";

export function AdminRoute() {
  return <ProtectedRoute requireAdmin />;
}
