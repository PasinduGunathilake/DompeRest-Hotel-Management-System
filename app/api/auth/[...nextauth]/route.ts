import { tracksAttendance } from "@/lib/roles";
import NextAuth, { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { logComplianceEvent } from "@/lib/compliance/logger";

if (!process.env.NEXTAUTH_SECRET) {
  throw new Error("NEXTAUTH_SECRET environment variable is missing. Please configure NEXTAUTH_SECRET in your environment.");
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          await logComplianceEvent({
            eventType: "AUTHENTICATION_EVENT",
            severity: "WARN",
            action: "LOGIN_FAILED",
            outcome: "failure",
            reason: "Missing username or password in credentials",
          });
          throw new Error("Missing username or password");
        }

        const staff = await prisma.staff.findUnique({
          where: { username: credentials.username }
        });

        if (!staff || !staff.is_active) {
          await logComplianceEvent({
            eventType: "AUTHENTICATION_EVENT",
            severity: "WARN",
            targetType: "user",
            targetId: staff?.staff_id || credentials.username,
            action: "LOGIN_FAILED",
            outcome: "failure",
            reason: !staff ? "User not found" : "Account is inactive/deactivated",
          });
          throw new Error("Invalid username or account is inactive");
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          staff.password_hash
        );

        if (!isPasswordValid) {
          await logComplianceEvent({
            eventType: "AUTHENTICATION_EVENT",
            severity: "WARN",
            actorUserId: staff.staff_id,
            actorRole: staff.role,
            targetType: "user",
            targetId: staff.staff_id,
            action: "LOGIN_FAILED",
            outcome: "failure",
            reason: "Invalid password provided",
          });
          throw new Error("Invalid password");
        }

        // Log successful login
        await logComplianceEvent({
          eventType: "AUTHENTICATION_EVENT",
          severity: "INFO",
          actorUserId: staff.staff_id,
          actorRole: staff.role,
          targetType: "user",
          targetId: staff.staff_id,
          action: "LOGIN_SUCCESS",
          outcome: "success",
          reason: "Successful credentials authentication",
        });


        // Administrative accounts are exempt from attendance.
        if (tracksAttendance(staff.role)) {
          try {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const existingAttendance = await prisma.attendance.findFirst({
              where: {
                staff_id: staff.staff_id,
                date: today
              }
            });

            if (!existingAttendance) {
              await prisma.attendance.create({
                data: {
                  staff_id: staff.staff_id,
                  date: today,
                  status: "present",
                  clock_in: new Date()
                }
              });

              // Send notification to Managers / Owners
              await prisma.notification.create({
                data: {
                  role_target: "Manager",
                  type: "ATTENDANCE_CLOCK_IN",
                  title: "Staff Attendance Checked In",
                  message: `${staff.first_name} ${staff.last_name} (${staff.role}) has clocked in on login.`,
                }
              });
            }
          } catch (error) {
            console.error("Auto-attendance logging failed:", error);
          }
        }

        return {
          id: staff.staff_id,
          staff_id: staff.staff_id,
          name: `${staff.first_name} ${staff.last_name}`,
          email: staff.email,
          role: staff.role,
          department: staff.department
        };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.staff_id = user.staff_id;
        token.role = user.role;
        token.department = user.department;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.staff_id = token.staff_id;
        session.user.role = token.role;
        session.user.department = token.department;
      }
      return session;
    }
  },
  pages: {
    signIn: "/login",
    error: "/login"
  },
  session: {
    strategy: "jwt",
    maxAge: 24 * 60 * 60 // 24 hours
  },
  secret: process.env.NEXTAUTH_SECRET
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };

