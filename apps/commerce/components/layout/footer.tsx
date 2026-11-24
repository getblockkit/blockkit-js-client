import Link from 'next/link'
import FooterMenu from '@/components/layout/footer-menu'
import LogoSquare from '@/components/logo-square'
import { getCollections } from '@/lib/blockkit'

const { COMPANY_NAME, SITE_NAME } = process.env

export default async function Footer() {
	const currentYear = new Date().getFullYear()
	const copyrightDate = 2026 + (currentYear > 2026 ? `-${currentYear}` : '')
	const collections = await getCollections().catch(() => {
		return []
	})
	const menu = [
		{ title: 'All products', path: '/search' },
		...collections.map((collection) => {
			return { title: collection.title, path: collection.path }
		}),
	]
	const copyrightName = COMPANY_NAME || SITE_NAME || ''

	return (
		<footer className="text-sm text-neutral-500 dark:text-neutral-400">
			<div className="mx-auto flex w-full max-w-7xl flex-col gap-6 border-t border-neutral-200 px-6 py-12 text-sm md:flex-row md:gap-12 md:px-4 min-[1320px]:px-0 dark:border-neutral-700">
				<div>
					<Link className="flex items-center gap-2 text-black md:pt-1 dark:text-white" href="/">
						<LogoSquare size="sm" />
						<span>{SITE_NAME}</span>
					</Link>
				</div>
				<FooterMenu menu={menu} />
			</div>
			<div className="border-t border-neutral-200 py-6 text-sm dark:border-neutral-700">
				<div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-1 px-4 md:flex-row md:gap-0 md:px-4 min-[1320px]:px-0">
					<p>
						&copy; {copyrightDate} {copyrightName}
						{copyrightName.length && !copyrightName.endsWith('.') ? '.' : ''} All rights reserved.
					</p>
					<hr className="mx-4 hidden h-4 w-[1px] border-l border-neutral-400 md:inline-block" />
					<p>
						Based on <a href="https://github.com/vercel/commerce">Next.js Commerce</a>
					</p>
					<p className="md:ml-auto">
						<span className="text-black dark:text-white">Payments by BlockKit</span>
					</p>
				</div>
			</div>
		</footer>
	)
}
