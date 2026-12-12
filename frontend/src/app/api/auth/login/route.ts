import { NextRequest, NextResponse } from "next/server";
import { DJANGO_URL, homeForRole, setSessionCookies } from "@/lib/session";

export async function POST(request: NextRequest) {
  const { username, password } = await request.json().catch(() => ({}));
  if (!username || !password) {
    return NextResponse.json({ error: "Username and password are required." }, { status: 400 });
  }

  try {
    const tokenRes = await fetch(`${DJANGO_URL}/auth/jwt/create/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
      cache: "no-store",
    });
    if (!tokenRes.ok) {
      const status = tokenRes.status === 401 ? 401 : 502;
      const error = status === 401 ? "Incorrect username or password." : "Login service unavailable.";
      return NextResponse.json({ error }, { status });
    }
    const { access, refresh } = await tokenRes.json();

    const meRes = await fetch(`${DJANGO_URL}/auth/users/me/`, {
      headers: { Authorization: `Bearer ${access}` },
      cache: "no-store",
    });
    const me = meRes.ok ? await meRes.json() : {};
    if (!me.role) {
      return NextResponse.json({ error: "This account is not linked to a care facility." }, { status: 403 });
    }

    const res = NextResponse.json({ username: me.username, role: me.role, redirectTo: homeForRole(me.role) });
    setSessionCookies(res, { access, refresh, role: me.role });
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Could not reach the server." }, { status: 502 });
  }
}
