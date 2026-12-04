/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode:false,
    images:{
        domains:['lh3.googleusercontent.com']
    },
    async rewrites() {
        return [
            {
                source: "/.well-known/oauth-protected-resource/api/mcp",
                destination: "/api/mcp/oauth/protected-resource",
            },
            {
                source: "/.well-known/oauth-authorization-server",
                destination: "/api/mcp/oauth/authorization-server",
            },
        ];
    },
};

export default nextConfig;
