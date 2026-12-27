import { redirect } from "next/navigation";
import { readSigned } from "@/lib/signed";
import { CodeForm } from "../../AuthForms";

export const metadata = { title: "Two-factor sign-in" };

export default async function CodePage() {
  if (!(await readSigned("2fa"))) redirect("/login");
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Two-factor sign-in</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Enter the 6-digit code from your authenticator app.</p>
      <CodeForm />
    </>
  );
}
