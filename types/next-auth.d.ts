import NextAuth, { DefaultSession } from "next-auth";
import { DefaultJWT } from "next-auth/jwt";

declare module "next-auth" {
  interface User {
    staff_id: string;
    role: string;
    department: string;
  }

  interface Session {
    user: {
      staff_id: string;
      role: string;
      department: string;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    staff_id: string;
    role: string;
    department: string;
  }
}
