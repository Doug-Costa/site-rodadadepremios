import type { MetadataRoute } from "next";
import { theme } from "@/lib/theme";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: theme.appName,
    short_name: theme.appName,
    description: theme.tagline,
    start_url: "/",
    display: "standalone",
    background_color: theme.background,
    theme_color: theme.themeColor,
    orientation: "any",
    icons: theme.brand ? [
      { src: theme.brand.icon192, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: theme.brand.icon512, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: theme.brand.maskable, sizes: "512x512", type: "image/png", purpose: "maskable" }
    ] : [
      { src: "/icons/icon-192.svg", sizes: "192x192", type: "image/svg+xml" },
      { src: "/icons/icon-512.svg", sizes: "512x512", type: "image/svg+xml" }
    ]
  };
}
