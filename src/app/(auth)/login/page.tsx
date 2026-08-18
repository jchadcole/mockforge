import Link from "next/link";
import { login } from "../actions";
import { AuthForm } from "../auth-form";

export default function LoginPage() {
  return (
    <>
      <AuthForm action={login} submitLabel="Log in" />
      <div className="mt-4 flex justify-between text-sm text-neutral-500">
        <Link href="/signup" className="hover:underline">
          Create an account
        </Link>
        <Link href="/reset-password" className="hover:underline">
          Forgot password?
        </Link>
      </div>
    </>
  );
}
