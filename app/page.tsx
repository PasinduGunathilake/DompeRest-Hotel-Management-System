import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export default async function Home() {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect("/login");
  }

  // Role-based redirect
  const role = session.user.role;
  switch (role) {
    case "SystemAdmin":
      redirect("/system-admin");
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
