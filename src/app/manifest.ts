import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Couple Wallet · กระเป๋าของเรา",
    short_name: "กระเป๋าของเรา",
    description: "ดูแลเงินของฉัน วางแผนอนาคตของเรา",
    lang: "th",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f6f8f7",
    theme_color: "#267b67",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    share_target: {
      action: "/share-target",
      method: "POST",
      enctype: "multipart/form-data",
      params: {
        files: [
          { name: "images", accept: ["image/jpeg", "image/png", "image/webp"] },
        ],
      },
    },
  };
}
