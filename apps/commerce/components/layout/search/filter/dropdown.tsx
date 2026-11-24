'use client'

import { ChevronDownIcon } from '@heroicons/react/24/outline'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { ListItem } from '.'
import { FilterItem } from './item'

/** The title of the item matching the page, or of the first item. */
function activeTitle(list: ListItem[], pathname: string, sort: string | null): string {
	const active = list.find((item) => {
		return 'path' in item ? pathname === item.path : sort === item.slug
	})

	return active?.title ?? list[0]?.title ?? ''
}

export default function FilterItemDropdown({ list }: { list: ListItem[] }) {
	const pathname = usePathname()
	const searchParams = useSearchParams()
	const [openSelect, setOpenSelect] = useState(false)
	const ref = useRef<HTMLDivElement>(null)

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (ref.current && !ref.current.contains(event.target as Node)) {
				setOpenSelect(false)
			}
		}

		window.addEventListener('click', handleClickOutside)

		return () => {
			window.removeEventListener('click', handleClickOutside)
		}
	}, [])

	return (
		<div className="relative" ref={ref}>
			<button
				type="button"
				onClick={() => {
					setOpenSelect(!openSelect)
				}}
				className="flex w-full items-center justify-between rounded-sm border border-black/30 px-4 py-2 text-sm dark:border-white/30"
			>
				<div>{activeTitle(list, pathname, searchParams.get('sort'))}</div>
				<ChevronDownIcon className="h-[14px]" />
			</button>
			{openSelect && (
				// biome-ignore lint/a11y/useKeyWithClickEvents: closes the list after a link inside it is followed
				// biome-ignore lint/a11y/noStaticElementInteractions: see above
				<div
					onClick={() => {
						setOpenSelect(false)
					}}
					className="absolute z-40 w-full rounded-b-md bg-white p-4 shadow-md dark:bg-black"
				>
					{list.map((item) => {
						return <FilterItem key={item.title} item={item} />
					})}
				</div>
			)}
		</div>
	)
}
