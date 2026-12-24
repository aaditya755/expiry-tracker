import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/server/auth";

export default async function Page() {
  if (await getCurrentUser()) redirect("/");
  return <AuthForm mode="signup" />;
}
