const isProd = process.env.NODE_ENV === 'production';
const repo = process.env.GITHUB_REPOSITORY?.split('/')?.[1] ?? '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',  // Esto permitirá que Next.js exporte los archivos estáticos
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "storage.googleapis.com" },
      // si usas dominio regional:
      // { protocol: "https", hostname: "*.storage.googleapis.com" },
    ],
    unoptimized: true, // Asegúrate de no duplicar la configuración de 'images'
  },
  basePath: isProd && repo ? `/${repo}` : '',
  assetPrefix: isProd && repo ? `/${repo}/` : '',
  trailingSlash: true,  // Esto asegura que todas las rutas tengan una barra al final
};

export default nextConfig;
