import { Plus } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/utils'
import './faq-section.css'

export interface FaqEntry {
	id: string
	question: string
	answer: ReactNode
}

export function FaqSection({
	entries,
	className,
}: {
	entries: readonly FaqEntry[]
	className?: string
}) {
	const { t } = useTranslation()
	const titleId = useId()

	return (
		<section
			aria-labelledby={titleId}
			className={cn('flex w-full flex-col gap-6 text-on-sky', className)}
		>
			<h2
				id={titleId}
				className='text-center text-3xl font-black tracking-tight sm:text-4xl'
			>
				{t('common.faq')}
			</h2>
			<div className='divide-y-2 divide-current/15 border-y-2 border-current/15'>
				{entries.map(entry => (
					<details key={entry.id} className='faq-item group'>
						<summary className='flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-5 text-lg leading-snug font-black outline-offset-4 sm:text-xl [&::-webkit-details-marker]:hidden'>
							{entry.question}
							<Plus
								aria-hidden='true'
								strokeWidth={3}
								className='size-6 shrink-0 transition-transform duration-300 group-open:rotate-45 group-hover:scale-110'
							/>
						</summary>
						<p className='pr-10 pb-5 font-medium opacity-80 sm:text-lg'>
							{entry.answer}
						</p>
					</details>
				))}
			</div>
		</section>
	)
}
