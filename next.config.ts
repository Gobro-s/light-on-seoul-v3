import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 옛 시민 주소(/citizen, 12-18까지)를 /s로. 온보딩(/citizen/login)은 12-19에 없앴으니 지도로 보낸다.
  // 테마길·주소가 아직 바뀔 수 있어 영구(308) 말고 임시(307)로 둔다.
  async redirects() {
    return [
      { source: "/citizen/login", destination: "/s", permanent: false },
      { source: "/citizen/q/:id", destination: "/s/:id", permanent: false },
      { source: "/citizen/:path*", destination: "/s/:path*", permanent: false },
    ];
  },
};

export default nextConfig;
