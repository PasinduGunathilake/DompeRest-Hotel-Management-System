import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

if (!process.env.BETTER_AUTH_SECRET) {
  throw new Error("BETTER_AUTH_SECRET environment variable is missing. Please configure BETTER_AUTH_SECRET in your environment.");
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),

  user: {
    modelName: "staff",
    fields: {
      emailVerified: "email_verified",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    additionalFields: {
      staff_id: { type: "string", input: false },
      role: { type: "string", input: false },
      department: { type: "string", input: false },
      is_active: { type: "boolean", input: false },
    },
  },

  session: {
    modelName: "session",
    fields: {
      userId: "user_id",
      expiresAt: "expires_at",
      ipAddress: "ip_address",
      userAgent: "user_agent",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    cookieCache: {
      enabled: true,
      maxAge: 60,
    },
  },

  account: {
    modelName: "account",
    fields: {
      userId: "user_id",
      accountId: "account_id",
      providerId: "provider_id",
      accessToken: "access_token",
      refreshToken: "refresh_token",
      idToken: "id_token",
      accessTokenExpiresAt: "access_token_expires_at",
      refreshTokenExpiresAt: "refresh_token_expires_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },

  verification: {
    modelName: "verification",
    fields: {
      expiresAt: "expires_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },

  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    // Reuse bcrypt so existing Staff.password_hash / Account.password values keep validating,
    // matching the hashing used by app/api/staff/route.ts staff provisioning.
    password: {
      hash: (password) => bcrypt.hash(password, 10),
      verify: ({ hash, password }) => bcrypt.compare(password, hash),
    },
  },

  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const staff = await prisma.staff.findUnique({ where: { id: session.userId } });
          if (!staff || !staff.is_active) {
            return false;
          }
        },
        after: async (session) => {
          // Ported from the old NextAuth CredentialsProvider.authorize() side effect:
          // auto-clock-in attendance + notify Managers, once per login, skipped for Owner.
          const staff = await prisma.staff.findUnique({ where: { id: session.userId } });
          if (!staff || staff.role === "Owner") return;

          const today = new Date();
          today.setHours(0, 0, 0, 0);

          const existingAttendance = await prisma.attendance.findFirst({
            where: { staff_id: staff.staff_id, date: today },
          });

          if (!existingAttendance) {
            await prisma.attendance.create({
              data: {
                staff_id: staff.staff_id,
                date: today,
                status: "present",
                clock_in: new Date(),
              },
            });

            await prisma.notification.create({
              data: {
                role_target: "Manager",
                type: "ATTENDANCE_CLOCK_IN",
                title: "Staff Attendance Checked In",
                message: `${staff.first_name} ${staff.last_name} (${staff.role}) has clocked in on login.`,
              },
            });
          }
        },
      },
    },
  },

  plugins: [nextCookies()],
});
