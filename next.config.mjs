/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      {
        source: '/',
        destination: '/study/index.html',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;