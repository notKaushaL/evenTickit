import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";

function AppShell() {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <Navbar />
      <Outlet />
    </div>
  );
}

function ViewPlaceholder({
  title,
  description,
  milestone,
}: {
  title: string;
  description: string;
  milestone: string;
}) {
  return (
    <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-[20px] leading-[26px] font-semibold tracking-[-0.02em]">
            {title}
          </CardTitle>
          <CardDescription className="text-[13px] leading-[18px] text-on-surface-variant">
            {description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="font-mono text-[12px] leading-[16px] text-muted-text uppercase">
            Scheduled in view {milestone}
          </p>
        </CardContent>
      </Card>
    </main>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route
            path="/"
            element={
              <ViewPlaceholder
                title="Upcoming Events"
                description="Events dashboard and search filters will appear here."
                milestone="F2–F3"
              />
            }
          />
          <Route
            path="/bookings"
            element={
              <ViewPlaceholder
                title="My Bookings"
                description="Your confirmed and cancelled ticket stubs will appear here."
                milestone="F4"
              />
            }
          />

          <Route element={<ProtectedRoute requireAdmin />}>
            <Route
              path="/admin"
              element={
                <ViewPlaceholder
                  title="Manage Events"
                  description="Admin event management table and controls will appear here."
                  milestone="F5"
                />
              }
            />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
