import { Ticket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";

function App() {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <main className="min-h-screen bg-surface bg-dot-pattern flex items-center justify-center p-6">
      <Card className="w-full max-w-[440px]">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Ticket className="size-4 text-primary" aria-hidden="true" />
            <CardTitle className="text-base font-semibold tracking-tight">Seatgrid</CardTitle>
          </div>
          <Badge variant="secondary" className="font-mono uppercase">
            {isAuthenticated ? (isAdmin ? "ADMIN" : "USER") : "READY"}
          </Badge>
        </CardHeader>
        <CardContent className="text-sm text-on-surface-variant">
          Frontend workspace scaffolded. Feature routes are scheduled in F1–F5.
        </CardContent>
      </Card>
    </main>
  );
}

export default App;
