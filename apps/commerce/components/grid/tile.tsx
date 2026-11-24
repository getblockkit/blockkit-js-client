import { CubeIcon } from '@heroicons/react/24/outline'
import clsx from 'clsx'
import Image from 'next/image'
import type { ProductPrice } from '@/lib/blockkit/types'
import Label from '../label'

export function GridTileImage({
	isInteractive = true,
	active,
	label,
	src,
	...props
}: {
	isInteractive?: boolean
	active?: boolean
	label?: {
		title: string
		price: ProductPrice
		position?: 'bottom' | 'center'
	}
	src?: string | null
} & Omit<React.ComponentProps<typeof Image>, 'src'>) {
	return (
		<div
			className={clsx(
				'group flex h-full w-full items-center justify-center overflow-hidden rounded-lg border bg-white hover:border-blue-600 dark:bg-black',
				{
					relative: label,
					'border-2 border-blue-600': active,
					'border-neutral-200 dark:border-neutral-800': !active,
				},
			)}
		>
			{src ? (
				<Image
					className={clsx(
						'relative h-full w-full object-contain p-[22%] [image-rendering:pixelated]',
						{
							'transition duration-300 ease-in-out group-hover:scale-105': isInteractive,
						},
					)}
					src={src}
					{...props}
				/>
			) : (
				// A product without thumbnails still gets a tile.
				<CubeIcon className="h-1/4 text-neutral-300 dark:text-neutral-700" aria-hidden="true" />
			)}
			{label ? <Label title={label.title} price={label.price} position={label.position} /> : null}
		</div>
	)
}
