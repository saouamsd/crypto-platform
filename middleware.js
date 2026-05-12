import { NextResponse } from "next/server";
import { isMaintenanceMode } from "./lib/maintenance";

function isPublicAsset(pathname) {
  // Skip Next internals & common static files
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.startsWith("/robots.txt") ||
    pathname.startsWith("/sitemap.xml")
  ) {
    return true;
  }

  // Rough heuristic for file extensions (css/js/images)
  return /\.[a-zA-Z0-9]+$/.test(pathname);
}

function isAllowedWhenMaintenance(pathname) {
  // Allowed:
  // - /admin and subpaths
  // - /maintenance and subpaths
  // - /api/admin/*
  // - /api/auth/*
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return true;
  if (pathname === "/maintenance" || pathname.startsWith("/maintenance/")) return true;
  if (pathname === "/api/admin" || pathname.startsWith("/api/admin/")) return true;
  if (pathname === "/api/auth" || pathname.startsWith("/api/auth/")) return true;
  return false;
}

export async function middleware(req) {
  const { pathname } = req.nextUrl;

  if (isPublicAsset(pathname)) return NextResponse.next();

  // Always allow the maintenance page / admin tools while we are in maintenance.
  if (isAllowedWhenMaintenance(pathname)) {
    return NextResponse.next();
  }

  const maintenance = await isMaintenanceMode();
  if (!maintenance) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/maintenance";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    // Apply to all routes except Next.js static assets
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"
  ]
};

