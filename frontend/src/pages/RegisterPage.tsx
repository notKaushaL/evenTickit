import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { formatApiErrorMessage } from "@/api/client";
import { AuthLayout, InlineErrorAlert } from "@/components/AuthLayout";
import { PasswordInput } from "@/components/PasswordInput";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError("Please enter your full name.");
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setIsSubmitting(true);
    try {
      await register({ name: trimmedName, email: trimmedEmail, password });
      navigate("/", { replace: true });
    } catch (err) {
      setError(formatApiErrorMessage(err, "Unable to create your account. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <Card className="w-full max-w-[400px] gap-4 py-6">
        <CardHeader className="gap-1">
          <CardTitle className="text-[20px] leading-[26px] font-semibold tracking-[-0.02em] text-on-surface">
            Create an account
          </CardTitle>
          <CardDescription className="text-[13px] leading-[18px] text-on-surface-variant">
            Register to book seats across upcoming Seatgrid events.
          </CardDescription>
          <CardAction>
            <Badge
              variant="secondary"
              className="bg-surface-muted text-on-surface-variant font-mono text-[11px] leading-[14px] tracking-[0.04em] uppercase"
            >
              /register
            </Badge>
          </CardAction>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="register-name" className="text-[12px] leading-[16px] font-medium text-on-surface">
                Full Name
              </Label>
              <Input
                id="register-name"
                type="text"
                autoComplete="name"
                placeholder="Elena Vance"
                value={name}
                disabled={isSubmitting}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="register-email" className="text-[12px] leading-[16px] font-medium text-on-surface">
                Email
              </Label>
              <Input
                id="register-email"
                type="email"
                autoComplete="email"
                placeholder="elena.vance@studio.co"
                value={email}
                disabled={isSubmitting}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="register-password" className="text-[12px] leading-[16px] font-medium text-on-surface">
                Password
              </Label>
              <PasswordInput
                id="register-password"
                autoComplete="new-password"
                placeholder="Create a password"
                aria-describedby="register-pw-hint"
                value={password}
                disabled={isSubmitting}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
              />
              <p id="register-pw-hint" className="text-[13px] leading-[18px] text-muted-text">
                Minimum 8 characters
              </p>
            </div>

            <InlineErrorAlert message={error} />

            <Button type="submit" disabled={isSubmitting} className="w-full h-9 text-[14px] font-medium tracking-[-0.01em]">
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Creating account...
                </>
              ) : (
                "Create Account"
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center pt-4 pb-6">
          <p className="text-[13px] leading-[18px] text-on-surface-variant text-center">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-medium text-on-surface underline underline-offset-4 hover:text-primary-hover"
            >
              Sign in
            </Link>
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  );
}
