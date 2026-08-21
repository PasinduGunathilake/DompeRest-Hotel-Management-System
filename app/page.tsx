import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function Home() {
  const session = await getSession();

  if (!session || !session.user) {
    redirect("/login");
  }

  // Role-based redirect
  const role = (session.user as { role?: string }).role;
  switch (role) {
    case "Owner":
    case "Manager":
      redirect("/dashboard");
    case "Receptionist":
      redirect("/receptionist");
    case "Cleaner":
      redirect("/cleaner");
    case "Cooker":
      redirect("/kitchen");
    default:
      redirect("/login");
  }
}
