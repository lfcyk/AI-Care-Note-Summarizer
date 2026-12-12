import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  DJANGO_URL,
  REFRESH_COOKIE,
  clearSessionCookies,
  refreshAccessToken,
  setSessionCookies,
} from "@/lib/session";

// Forwards browser requests to Django, attaching the JWT from the httpOnly cookie
// and refreshing it when it has expired. Only these backend paths are reachable.
const ALLOWED_PREFIXES = ["api/", "auth/users/me/"];

async function forward(request: NextRequest, path: string, token?: string) {
  const url = `${DJANGO_URL}/${path}${request.nextUrl.search}`;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const contentType = request.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;
  const hasBody = !["GET", "HEAD"].includes(request.method);
  return fetch(url, {
    method: request.method,
    headers,
    body: hasBody ? await request.clone().text() : undefined,
    cache: "no-store",
  });
}

async function handler(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const path = segments.join("/") + "/";
  if (!ALLOWED_PREFIXES.some((p) => path.startsWith(p))) {
    return NextResponse.json({ detail: "Not found." }, { status: 404 });
  }

  let access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  let refreshed = false;

  if (!access && refresh) {
    access = (await refreshAccessToken(refresh)) ?? undefined;
    refreshed = !!access;
  }

  let upstream = await forward(request, path, access);
  if (upstream.status === 401 && refresh && !refreshed) {
    access = (await refreshAccessToken(refresh)) ?? undefined;
    if (access) {
      refreshed = true;
      upstream = await forward(request, path, access);
    }
  }

  const body = upstream.status === 204 ? null : await upstream.text();
  const res = new NextResponse(body, {
    status: upstream.status,
    headers: { "Content-Type": upstream.headers.get("content-type") ?? "application/json" },
  });
  if (upstream.status === 401) clearSessionCookies(res);
  else if (refreshed) setSessionCookies(res, { access });
  return res;
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
