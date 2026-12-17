/** @type {import('next').NextConfig} */
const nextConfig = {
  // the home page markup lives in src/home/home.html and is read on the server
  outputFileTracingIncludes: { '/': ['./src/home/**/*'] },
  images: { unoptimized: true },
};
export default nextConfig;
