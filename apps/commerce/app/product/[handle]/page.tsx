import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { GridTileImage } from '@/components/grid/tile'
import Footer from '@/components/layout/footer'
import { Gallery } from '@/components/product/gallery'
import { ProductDescription } from '@/components/product/product-description'
import { getProduct, getProductRecommendations } from '@/lib/blockkit'
import { toDecimalAmount } from '@/lib/utils'

/** `<` in the JSON-LD, escaped so a label can't close the script tag. */
const LESS_THAN_REGEX = /</g

export async function generateMetadata(props: {
	params: Promise<{ handle: string }>
}): Promise<Metadata> {
	const { handle } = await props.params
	const product = await getProduct(handle)

	if (!product) {
		return notFound()
	}

	return {
		title: product.title,
		description: product.description,
		openGraph: product.featuredImage
			? { images: [{ url: product.featuredImage.url, alt: product.featuredImage.altText }] }
			: null,
	}
}

export default async function ProductPage(props: { params: Promise<{ handle: string }> }) {
	const { handle } = await props.params
	const product = await getProduct(handle)

	if (!product) {
		return notFound()
	}

	const productJsonLd = {
		'@context': 'https://schema.org',
		'@type': 'Product',
		name: product.title,
		description: product.description,
		image: product.featuredImage?.url,
		offers: {
			'@type': 'Offer',
			availability: 'https://schema.org/InStock',
			priceCurrency: product.price.currencyCode,
			price: toDecimalAmount(product.price.amount, product.price.currencyCode),
		},
	}

	return (
		<>
			<script
				type="application/ld+json"
				// biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD of the shop's own catalog
				dangerouslySetInnerHTML={{
					__html: JSON.stringify(productJsonLd).replace(LESS_THAN_REGEX, '\\u003c'),
				}}
			/>
			<div className="mx-auto max-w-(--breakpoint-2xl) px-4">
				<div className="flex flex-col rounded-lg border border-neutral-200 bg-white p-8 md:p-12 lg:flex-row lg:gap-8 dark:border-neutral-800 dark:bg-black">
					<div className="h-full w-full basis-full lg:basis-4/6">
						<Suspense
							fallback={
								<div className="relative aspect-square h-full max-h-[550px] w-full overflow-hidden" />
							}
						>
							<Gallery
								images={product.images.slice(0, 5).map((image) => {
									return { src: image.url, altText: image.altText }
								})}
							/>
						</Suspense>
					</div>

					<div className="basis-full lg:basis-2/6">
						<ProductDescription product={product} />
					</div>
				</div>
				<RelatedProducts id={product.id} />
			</div>
			<Footer />
		</>
	)
}

async function RelatedProducts({ id }: { id: string }) {
	const relatedProducts = await getProductRecommendations(id)

	if (!relatedProducts.length) {
		return null
	}

	return (
		<div className="py-8">
			<h2 className="mb-4 text-2xl font-bold">Related Products</h2>
			<ul className="flex w-full gap-4 overflow-x-auto pt-1">
				{relatedProducts.map((product) => {
					return (
						<li
							key={product.handle}
							className="aspect-square w-full flex-none min-[475px]:w-1/2 sm:w-1/3 md:w-1/4 lg:w-1/5"
						>
							<Link
								className="relative h-full w-full"
								href={`/product/${product.handle}`}
								prefetch={true}
							>
								<GridTileImage
									alt={product.title}
									label={{ title: product.title, price: product.price }}
									src={product.featuredImage?.url}
									fill
									sizes="(min-width: 1024px) 20vw, (min-width: 768px) 25vw, (min-width: 640px) 33vw, (min-width: 475px) 50vw, 100vw"
								/>
							</Link>
						</li>
					)
				})}
			</ul>
		</div>
	)
}
