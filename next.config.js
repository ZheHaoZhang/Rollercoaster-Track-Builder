/** @type {import('next').NextConfig} */
const nextConfig = {
  // 優化 Vercel 部署
  experimental: {
    optimizePackageImports: ['framer-motion', 'lottie-react'],
  },
  
  // 圖片優化設置
  images: {
    domains: ['localhost'],
    formats: ['image/webp', 'image/avif'],
  },
  
  // 靜態資源優化
  compress: true,
  
  // PWA 相關設置（可選）
  // 如果需要離線功能可以啟用
  // swcMinify: true,
  
  // 環境變量
  env: {
    CUSTOM_KEY: process.env.CUSTOM_KEY,
  },
  
  // 構建優化
  compiler: {
    // 移除 console.log（生產環境）
    removeConsole: process.env.NODE_ENV === 'production',
  },
  
  // Webpack 配置
  webpack: (config, { isServer }) => {
    // 修復 Tesseract.js 在客戶端的問題
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
      };
    }
    
    // 優化 bundle 大小
    config.optimization.splitChunks = {
      chunks: 'all',
      cacheGroups: {
        vendor: {
          test: /[\\/]node_modules[\\/]/,
          name: 'vendors',
          chunks: 'all',
        },
      },
    };
    
    return config;
  },
  
  // 頭部設置
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
        ],
      },
    ];
  },
  
  // 重寫規則（如果需要）
  async rewrites() {
    return [
      {
        source: '/api/health',
        destination: '/api/health',
      },
    ];
  },
};

module.exports = nextConfig;