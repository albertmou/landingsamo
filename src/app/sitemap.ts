import type { MetadataRoute } from "next";
import { demos } from "./data/landing";
import { siteUrl } from "./site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", ...demos.map((d) => d.href), "/privacidad", "/terminos"].map((path) => ({
    url: `${siteUrl}${path}`,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.6,
  }));
}
