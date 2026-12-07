import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";
import bundleAnalyzer from "@next/bundle-analyzer";
import withSerwistInit from "@serwist/next";

// Lockfiles in parent dirs (e.g. ~/package-lock.json) make Turbopack pick the wrong root
// and crash with "Failed to open database / invalid digit found in string".
const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const withBundleAnalyzer = bundleAnalyzer({
    enabled: process.env.ANALYZE === "true",
});

const withSerwist = withSerwistInit({
    swSrc: "src/sw.ts",
    swDest: "public/sw.js",
    disable: process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_PWA_ENABLED !== "true",
    register: false,
    reloadOnOnline: true,
    globPublicPatterns: ["icons/**/*", "logo.svg"],
});

// O otimizador do `next/image` só serve a foto pública do Supabase Storage. A
// URL assinada de anexo privado mora em `/object/sign/` e leva `?token=`: o
// caminho e o `search: ""` a deixam fora, para ela nunca ir ao cache dele.
const supabaseUrl = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL.trim()) : null
  } catch {
    return null
  }
})()

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseUrl
      ? [
          {
            protocol: supabaseUrl.protocol.replace(":", "") as "http" | "https",
            hostname: supabaseUrl.hostname,
            port: supabaseUrl.port,
            pathname: "/storage/v1/object/public/**",
            search: "",
          },
        ]
      : [],
  },
  // O servidor de desenvolvimento bloqueia recursos internos pedidos de outra
  // origem, e `127.0.0.1` conta como outra origem que não `localhost`. O
  // Playwright usa `127.0.0.1` como base, então o pacote do cliente não descia
  // e a página nunca hidratava: o clique em "Entrar" virava envio nativo do
  // formulário e o setup autenticado esperava um redirecionamento que nunca vinha.
  // Só vale em `next dev`; em produção este campo não existe.
  allowedDevOrigins: ["127.0.0.1"],
  turbopack: {
    root: projectRoot,
  },
  // O atalho saía sem nome nem aviso de anexo, e o iPhone (no app instalado)
  // o guardava como "Lançar gasto.shortcut.html": o app Atalhos não o abria.
  // Com o anexo, o nome e o tipo binário declarados, ele chega como `.shortcut`.
  async headers() {
    // Um nome por arquivo; o `source` casa o caminho decodificado e o
    // codificado (`Lan.*` cobre o `ç` ou o `%C3%A7`), e nenhum casa o do outro.
    const atalho = (source: string, ascii: string, utf8: string) => ({
      source,
      headers: [
        { key: "Content-Type", value: "application/octet-stream" },
        {
          key: "Content-Disposition",
          value: `attachment; filename="${ascii}.shortcut"; filename*=UTF-8''${utf8}.shortcut`,
        },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    })
    return [
      atalho("/atalho/:arquivo(Lan.*gasto\\.shortcut)", "Lancar gasto", "Lan%C3%A7ar%20gasto"),
      atalho("/atalho/:arquivo(Lan.*r.*pido\\.shortcut)", "Lancar gasto rapido", "Lan%C3%A7ar%20gasto%20r%C3%A1pido"),
    ]
  },
  async redirects() {
    return [
      {
        source: "/dashboard/settings",
        destination: "/settings",
        permanent: true,
      },
      {
        source: "/dashboard/transactions",
        destination: "/transactions",
        permanent: true,
      },
      {
        source: "/dashboard/wallets",
        destination: "/dashboard",
        permanent: true,
      },
      {
        source: "/wallets",
        destination: "/dashboard",
        permanent: true,
      },
      {
        source: "/wallets/:path*",
        destination: "/dashboard",
        permanent: true,
      },
      {
        source: "/dashboard/categories",
        destination: "/categories",
        permanent: true,
      },
      {
        source: "/assets",
        destination: "/credit-cards",
        permanent: true,
      },
      {
        source: "/assets/:path*",
        destination: "/credit-cards",
        permanent: true,
      },
      {
        source: "/settings/credit-cards",
        destination: "/credit-cards",
        permanent: true,
      },
      {
        // A gaveta de notificações abre pela query no shell do app.
        source: "/notifications",
        destination: "/dashboard?notifications=1",
        permanent: false,
      },
    ]
  },
};

export default withSerwist(withBundleAnalyzer(nextConfig));
