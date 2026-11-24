import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	images: {
		// Thumbnails come from the shop's public bucket, whose host differs per deployment.
		unoptimized: true,
	},
}

export default nextConfig
