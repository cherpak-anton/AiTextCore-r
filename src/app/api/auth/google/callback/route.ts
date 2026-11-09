import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { cabinets, grants, users } from "@/db/schema";
import { TOS_VERSION } from "@/lib/legal";
import {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REDIRECT_URI,
  GOOGLE_TOKEN_URL,
  GOOGLE_USERINFO_URL,
  STATE_COOKIE,
} from "@/lib/google-oauth";
import { createSession } from "@/lib/session";
import { siteUrl } from "@/lib/site";

type GoogleTokenResponse = { access_token?: string };
type GoogleProfile = { sub?: string; email?: string; email_verified?: boolean; picture?: string };

// Находит или заводит пользователя по профилю Google, как в старом проекте (callback/route.ts):
// знакомый googleId — это он; email уже есть — связываем googleId; иначе новый пользователь
// с личным кабинетом, где он владелец.
async function findOrCreateGoogleUser(profile: GoogleProfile, uiLanguage: string): Promise<string> {
  const sub = profile.sub!;
  const email = profile.email!.trim().toLowerCase();

  return db.transaction(async (tx) => {
    const [byGoogleId] = await tx.select({ id: users.id }).from(users).where(eq(users.googleId, sub));
    if (byGoogleId) return byGoogleId.id;

    const [byEmail] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (byEmail) {
      await tx.update(users).set({ googleId: sub }).where(eq(users.id, byEmail.id));
      return byEmail.id;
    }

    const [user] = await tx
      .insert(users)
      .values({ email, googleId: sub, avatarUrl: profile.picture, tosAcceptedAt: new Date(), tosVersion: TOS_VERSION, uiLanguage })
      .returning();
    const [cabinet] = await tx.insert(cabinets).values({ name: email, type: "personal" }).returning();
    await tx.insert(grants).values({
      subjectUserId: user.id,
      resourceType: "cabinet",
      resourceId: cabinet.id,
      role: "owner",
      status: "accepted",
      canDelegate: true,
      grantedByUserId: user.id,
    });
    return user.id;
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const errorParam = url.searchParams.get("error");

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(STATE_COOKIE)?.value;
  cookieStore.delete(STATE_COOKIE);

  if (errorParam || !code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(siteUrl("/?error=google_failed"));
  }

  try {
    const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: GOOGLE_REDIRECT_URI,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) return NextResponse.redirect(siteUrl("/?error=google_failed"));
    const tokenData = (await tokenRes.json()) as GoogleTokenResponse;
    if (!tokenData.access_token) return NextResponse.redirect(siteUrl("/?error=google_failed"));

    const profileRes = await fetch(GOOGLE_USERINFO_URL, { headers: { Authorization: `Bearer ${tokenData.access_token}` } });
    if (!profileRes.ok) return NextResponse.redirect(siteUrl("/?error=google_failed"));
    const profile = (await profileRes.json()) as GoogleProfile;
    if (!profile.sub || !profile.email || !profile.email_verified) return NextResponse.redirect(siteUrl("/?error=google_failed"));

    const uiLanguage = cookieStore.get("ui-language")?.value ?? "ru";
    const userId = await findOrCreateGoogleUser(profile, uiLanguage);
    await createSession(userId);
  } catch {
    return NextResponse.redirect(siteUrl("/?error=google_failed"));
  }

  return NextResponse.redirect(siteUrl("/library"));
}
