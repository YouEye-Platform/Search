import { createCanvasProxy } from "@/lib/proxy";
import { initSession } from "@/lib/auth";

initSession("ye-search");

export const proxy = createCanvasProxy({
  appId: "ye-search",
  publicRoutes: ["/embed/"],
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons).*)"],
};
