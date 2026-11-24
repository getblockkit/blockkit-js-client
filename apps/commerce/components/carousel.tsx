import Link from 'next/link'
import { getProducts } from '@/lib/blockkit'
import { GridTileImage } from './grid/tile'

/** Every product of the shop, scrolling along the homepage. */
export async function Carousel() {
	const products = await getProducts()

	if (!products.length) {
		return null
	}

	// Purposefully duplicating products to make the carousel loop and not run out of products on wide screens.
	const carouselProducts = [0, 1, 2].flatMap((copy) => {
		return products.map((product) => {
			return { copy, product }
		})
	})

	return (
		<div className="w-full overflow-x-auto pb-6 pt-1">
			<ul className="flex animate-carousel gap-4">
				{carouselProducts.map(({ copy, product }) => {
					return (
						<li
							key={`${product.handle}-${copy}`}
							className="relative aspect-square h-[30vh] max-h-[275px] w-2/3 max-w-[475px] flex-none md:w-1/3"
						>
							<Link href={`/product/${product.handle}`} className="relative h-full w-full">
								<GridTileImage
									alt={product.title}
									label={{ title: product.title, price: product.price }}
									src={product.featuredImage?.url}
									fill
									sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
								/>
							</Link>
						</li>
					)
				})}
			</ul>
		</div>
	)
}
