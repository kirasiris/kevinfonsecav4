/** @type {import('next').NextConfig} */
const nextConfig = {
	compress: true,
	devIndicators: {
		position: "bottom-right",
	},
	poweredByHeader: false,
	reactStrictMode: true,
	agentRules: false,
	experimental: {
		agentUpgrade: false,
		agentFeedback: false,
	},
	images: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "**",
			},
			{
				protocol: "http",
				hostname: "**",
			},
		],
	},
};

export default nextConfig;
