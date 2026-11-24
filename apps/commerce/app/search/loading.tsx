import Grid from '@/components/grid'

/** Placeholder tiles while the results load. */
const PLACEHOLDERS = Array.from({ length: 12 }, (_, index) => {
	return `placeholder-${index}`
})

export default function Loading() {
	return (
		<>
			<div className="mb-4 h-6" />
			<Grid className="grid-cols-2 lg:grid-cols-3">
				{PLACEHOLDERS.map((key) => {
					return (
						<Grid.Item key={key} className="animate-pulse bg-neutral-100 dark:bg-neutral-800" />
					)
				})}
			</Grid>
		</>
	)
}
