'use client'

import clsx from 'clsx'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import type { SortFilterItem as SortFilterItemType } from '@/lib/constants'
import { createUrl } from '@/lib/utils'
import type { ListItem, PathFilterItem as PathFilterItemType } from '.'

function PathFilterItem({ item }: { item: PathFilterItemType }) {
	const pathname = usePathname()
	const searchParams = useSearchParams()
	const active = pathname === item.path
	const newParams = new URLSearchParams(searchParams.toString())
	const className = clsx(
		'w-full text-sm underline-offset-4 hover:underline dark:hover:text-neutral-100',
		{ 'underline underline-offset-4': active },
	)

	newParams.delete('q')

	return (
		<li className="mt-2 flex text-black dark:text-white">
			{active ? (
				<p className={className}>{item.title}</p>
			) : (
				<Link href={createUrl(item.path, newParams)} className={className}>
					{item.title}
				</Link>
			)}
		</li>
	)
}

function SortFilterItem({ item }: { item: SortFilterItemType }) {
	const pathname = usePathname()
	const searchParams = useSearchParams()
	const active = searchParams.get('sort') === item.slug
	const q = searchParams.get('q')
	const href = createUrl(
		pathname,
		new URLSearchParams({
			...(q && { q }),
			...(item.slug?.length && { sort: item.slug }),
		}),
	)
	const className = clsx('w-full hover:underline hover:underline-offset-4', {
		'underline underline-offset-4': active,
	})

	return (
		<li className="mt-2 flex text-sm text-black dark:text-white">
			{active ? (
				<p className={className}>{item.title}</p>
			) : (
				<Link prefetch={false} href={href} className={className}>
					{item.title}
				</Link>
			)}
		</li>
	)
}

export function FilterItem({ item }: { item: ListItem }) {
	return 'path' in item ? <PathFilterItem item={item} /> : <SortFilterItem item={item} />
}
