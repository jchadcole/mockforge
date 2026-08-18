import { UpdatePasswordForm } from "./update-password-form";

// Reached via the link in the password-reset email. Supabase's client-side
// SDK exchanges the URL's recovery token for a session before this renders,
// so by the time the form submits, updatePassword() has an authenticated
// session to act on.
export default function ConfirmResetPage() {
  return <UpdatePasswordForm />;
}
