module.exports = {
  poweredByHeader: false,
  experimental: { cpus: 2 },
  async rewrites() {
    return [{ source: "/catalog", destination: "/api/catalog" }];
  },
};
