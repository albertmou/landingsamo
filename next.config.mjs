/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Los respaldos que se restauran pueden pasar del megabyte que permite Next por defecto.
    serverActions: { bodySizeLimit: "10mb" },
  },
};

export default nextConfig;
