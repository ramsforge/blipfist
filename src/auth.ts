import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import Discord from "next-auth/providers/discord";
import { PrismaAdapter } from "@auth/prisma-adapter";
import type { Adapter } from "next-auth/adapters";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/utils";

const AVATAR_POOL = [
  "/avatars/cat-violet.svg",
  "/avatars/cat-teal.svg",
  "/avatars/bot-amber.svg",
  "/avatars/ghost-cyan.svg",
];

async function buildUniqueHandle(seed: string): Promise<string> {
  const base = slugify(seed).replace(/-/g, "_").slice(0, 18) || "player";
  const existing = await prisma.user.findUnique({ where: { handle: base } });
  if (!existing) return base;

  for (let i = 0; i < 6; i++) {
    const suffix = Math.floor(100 + Math.random() * 900);
    const candidate = `${base.slice(0, 14)}_${suffix}`;
    const clash = await prisma.user.findUnique({ where: { handle: candidate } });
    if (!clash) return candidate;
  }
  return `player_${Date.now().toString(36)}`;
}

function createBlipfistAdapter(): Adapter {
  const base = PrismaAdapter(prisma);
  return {
    ...base,
    async createUser(data) {
      const seed = data.name || data.email?.split("@")[0] || "player";
      const handle = await buildUniqueHandle(seed);
      const avatar =
        data.image || AVATAR_POOL[Math.floor(Math.random() * AVATAR_POOL.length)];

      return prisma.user.create({
        data: {
          name: data.name ?? handle,
          email: data.email,
          emailVerified: data.emailVerified ?? null,
          image: avatar,
          handle,
        },
      });
    },
  };
}

const credentialsSchema = z.object({
  email: z.string().trim().min(1),
  password: z.string().min(6),
});

const providers = [
  Credentials({
    name: "Email & Password",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(rawCredentials) {
      const parsed = credentialsSchema.safeParse(rawCredentials);
      if (!parsed.success) return null;

      const identifier = parsed.data.email.toLowerCase();
      const user = await prisma.user.findFirst({
        where: {
          OR: [{ email: identifier }, { handle: identifier }],
        },
      });

      if (!user || !user.passwordHash) return null;
      const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
      if (!valid) return null;

      return {
        id: user.id,
        email: user.email,
        name: user.name ?? user.handle,
        image: user.image,
        handle: user.handle,
      };
    },
  }),
  ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
    ? [
        Google({
          clientId: process.env.AUTH_GOOGLE_ID,
          clientSecret: process.env.AUTH_GOOGLE_SECRET,
        }),
      ]
    : []),
  ...(process.env.AUTH_DISCORD_ID && process.env.AUTH_DISCORD_SECRET
    ? [
        Discord({
          clientId: process.env.AUTH_DISCORD_ID,
          clientSecret: process.env.AUTH_DISCORD_SECRET,
        }),
      ]
    : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  adapter: createBlipfistAdapter(),
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers,
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.handle =
          (user as { handle?: string }).handle ??
          token.handle ??
          (await prisma.user
            .findUnique({ where: { id: user.id }, select: { handle: true } })
            .then((u) => u?.handle));
      }
      if (trigger === "update" && session?.name) {
        token.name = session.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = String(token.id);
        session.user.handle = String(token.handle ?? "");
      }
      return session;
    },
  },
});

export function getConfiguredOAuthProviders(): { google: boolean; discord: boolean } {
  return {
    google: Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET),
    discord: Boolean(process.env.AUTH_DISCORD_ID && process.env.AUTH_DISCORD_SECRET),
  };
}
