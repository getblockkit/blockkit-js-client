import { Carousel } from '@/components/carousel'
import { ThreeItemGrid } from '@/components/grid/three-items'
import Footer from '@/components/layout/footer'

export const metadata = {
	description: 'A Next.js Commerce storefront selling a BlockKit shop.',
	openGraph: { type: 'website' },
}

export default function HomePage() {
	return (
		<>
			<ThreeItemGrid />
			<Carousel />
			<Footer />
		</>
	)
}
