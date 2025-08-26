// src/lib/auth.ts
import { NextAuthOptions, User as NAUser, Session } from "next-auth"
import { JWT } from "next-auth/jwt"
import Credentials from "next-auth/providers/credentials"
import Google from "next-auth/providers/google"
import { PrismaAdapter } from "@next-auth/prisma-adapter"
import { prisma } from "./primsa"
import { compare } from "bcryptjs"
import { z } from "zod"

// ==== Augmentación de tipos ====
// Extiende next-auth para que User/Session tengan id y role
declare module "next-auth" {
  interface User {
    id: string
    name?: string | null
    email?: string | null
    image?: string | null
    role?: "viewer" | "editor" | "admin" | "superadmin"
  }

  interface Session {
    user: {
      id?: string
      name?: string | null
      email?: string | null
      image?: string | null
      role?: "viewer" | "editor" | "admin" | "superadmin"
    }
  }
}

// Extiende next-auth/jwt para tipar token
declare module "next-auth/jwt" {
  interface JWT {
    id?: string
    role?: "viewer" | "editor" | "admin" | "superadmin"
  }
}
// =================================

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
})

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      name: "credentials",
      credentials: { email: {}, password: {} },
      authorize: async (raw): Promise<NAUser | null> => {
        const parsed = credentialsSchema.safeParse(raw)
        if (!parsed.success) return null
        const { email, password } = parsed.data

        const dbUser = await prisma.user.findUnique({ where: { email } })
        if (!dbUser?.passwordHash) return null

        const ok = await compare(password, dbUser.passwordHash)
        if (!ok) return null

        return {
          id: dbUser.id,
          name: dbUser.name ?? "",
          email: dbUser.email ?? undefined,
          image: null,
          role: (dbUser.role ?? "viewer") as "viewer" | "editor" | "admin" | "superadmin",
        }
      },
    }),
    Google({
      clientId: process.env.GOOGLE_ID || "",
      clientSecret: process.env.GOOGLE_SECRET || "",
    }),
  ],
  callbacks: {
    async jwt({ token, user }: { token: JWT; user?: NAUser }) {
      if (user) {
        token.role = user.role || "viewer"
        token.id = user.id
      }
      return token
    },
    async session({ session, token }: { session: Session; token: JWT }) {
      session.user.role = token.role ?? "viewer"
      session.user.id = token.id
      return session
    },
  },
  secret: process.env.AUTH_SECRET,
}
