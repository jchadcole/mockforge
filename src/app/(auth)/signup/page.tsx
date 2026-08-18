import Link from "next/link";
import { signup } from "../actions";
import { AuthForm } from "../auth-form";

export default function SignupPage() {
  return (
    <>
      <AuthForm action={signup} submitLabel="Sign up" />
      <p className="mt-4 text-sm text-neutral-500">
        Already have an account?{" "}
        <Link href="/login" className="hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}
