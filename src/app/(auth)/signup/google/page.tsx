import { redirect } from "next/navigation";
import type { GoogleProfile } from "@/lib/google";
import { readSigned } from "@/lib/signed";
import { GoogleSignupForm } from "../../AuthForms";

export const metadata = { title: "Finish signing up" };

export default async function GoogleSignupPage() {
  const g = await readSigned<GoogleProfile>("gsignup");
  if (!g) redirect("/signup");
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Pick a username</h1>
      <p className="mb-6 mt-1 break-words text-sm text-muted">Signing up as {g.email}.</p>
      <GoogleSignupForm />
    </>
  );
}
