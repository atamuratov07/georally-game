import { playableCountryPool } from '@georally/country-catalog'
import type { MasteryLevel } from '@georally/mastery'
import { Check } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useCurrentLocale } from '@/app/LocaleContext'
import {
	MASTERY_FILL,
	RING_COLORS,
	UNSEEN_FILL,
} from '@/mastery/map/masteryStyles'
import { getRegionLabel } from '@/shared/i18n'
import { HitRing } from '@/shared/map/HitRing'
import { Button, TextButton } from '@/shared/ui'
import { cn } from '@/shared/utils'
import { CountryCardsIcon } from '@/shared/widgets/CountryCardsIcon'
import { outlinedText } from '@/shared/widgets/outlinedText'
import { DemoMap } from './DemoMap'
import { demoName } from './demoNames'
import { DemoScreen } from './DemoScreen'
import { cameraFor, DEMO_COUNTRIES, labelPoint, onScreen } from './demoWorld'
import { useDemoTicks } from './useDemoTicks'

interface CardState {
	level: MasteryLevel
	fading?: boolean
}

const START: Readonly<Record<string, CardState>> = {
	'250': { level: 'mastered' },
	'724': { level: 'mastered' },
	'380': { level: 'mastered' },
	'276': { level: 'mastered' },
	'826': { level: 'mastered' },
	'372': { level: 'familiar' },
	'528': { level: 'familiar' },
	'056': { level: 'familiar' },
	'756': { level: 'familiar' },
	'040': { level: 'familiar' },
	'300': { level: 'familiar' },
	'752': { level: 'familiar' },
	'578': { level: 'familiar' },
	'208': { level: 'familiar' },
	'620': { level: 'familiar', fading: true },
	'246': { level: 'familiar', fading: true },
	'203': { level: 'learning' },
	'348': { level: 'learning' },
}

const REVIEWS = [
	{ id: '203', ask: 20, next: { level: 'familiar' } },
	{ id: '620', ask: 12, next: { level: 'familiar' } },
	{ id: '300', ask: 12, next: { level: 'mastered' } },
] as const
const OFFERED = ['616', '642', '703']

const REVIEW_HOLD = 18
const OFFER_PRESS = 16
const OFFER_ADD = 20
const OFFER_TICKS = 46
const END_TICKS = 10
const STEPS = [
	...REVIEWS.map(review => review.ask + REVIEW_HOLD),
	OFFER_TICKS,
	END_TICKS,
]
const OFFER_STEP = REVIEWS.length

const CAMERA = cameraFor([-11, 35, 33, 62], { top: 120, bottom: 90, side: 24 })
const SHAPES = new Map(DEMO_COUNTRIES.map(country => [country.id, country.d]))
const EUROPE_TOTAL = Object.values(playableCountryPool.countriesById).filter(
	country => country.continent === 'europe',
).length
const COUNT_TEXT = outlinedText(5, 4)
const HATCH_SIZE = 12 / CAMERA.k
const POP = { type: 'spring', stiffness: 500, damping: 20 } as const

const centreOf = (id: string) => onScreen(labelPoint(id), CAMERA)

function cardsAt(step: number, at: number) {
	const cards = new Map(Object.entries(START))
	REVIEWS.forEach((review, index) => {
		if (index < step || (index === step && at >= review.ask)) {
			cards.set(review.id, review.next)
		}
	})
	if (step > OFFER_STEP || (step === OFFER_STEP && at >= OFFER_ADD)) {
		for (const id of OFFERED) cards.set(id, { level: 'learning' })
	}
	return cards
}

export default function ReviewDemo({ active }: { active: boolean }) {
	const { t } = useTranslation()
	const locale = useCurrentLocale()
	const { cycle, step, at, still } = useDemoTicks(
		STEPS,
		STEPS.reduce((sum, ticks) => sum + ticks, 0) - 1,
		active,
	)

	const cards = cardsAt(step, at)
	const review = REVIEWS[step] as (typeof REVIEWS)[number] | undefined
	const answered = review !== undefined && at >= review.ask
	const offering = step >= OFFER_STEP
	const added = step > OFFER_STEP || at >= OFFER_PRESS
	const changed = still
		? []
		: answered
			? [review.id]
			: step === OFFER_STEP && at >= OFFER_ADD
				? OFFERED
				: []
	const known = [...cards.values()].filter(
		card => card.level !== 'learning',
	).length
	const fading = [...cards].filter(([, card]) => card.fading)

	return (
		<DemoScreen>
			<DemoMap
				camera={CAMERA}
				fillOf={id => {
					const card = cards.get(id)
					return card ? MASTERY_FILL[card.level] : UNSEEN_FILL
				}}
			>
				<defs>
					<pattern
						id='review-demo-fading'
						patternUnits='userSpaceOnUse'
						width={HATCH_SIZE}
						height={HATCH_SIZE}
						patternTransform='rotate(45)'
					>
						<rect
							width={HATCH_SIZE * 0.35}
							height={HATCH_SIZE}
							fill='rgba(255, 255, 255, 0.7)'
						/>
					</pattern>
				</defs>
				<AnimatePresence>
					{fading.map(([id]) => (
						<motion.path
							key={id}
							d={SHAPES.get(id)}
							fill='url(#review-demo-fading)'
							exit={{ opacity: 0 }}
							transition={{ duration: 0.4 }}
						/>
					))}
				</AnimatePresence>
				{changed.map(id => {
					const card = cards.get(id)
					return card ? (
						<motion.path
							key={`${cycle}:${id}`}
							d={SHAPES.get(id)}
							fill={MASTERY_FILL[card.level]}
							stroke={RING_COLORS[card.level]}
							strokeWidth={2.5}
							strokeLinejoin='round'
							vectorEffect='non-scaling-stroke'
							style={{
								transformBox: 'fill-box',
								transformOrigin: 'center',
							}}
							initial={{ scale: 1 }}
							animate={{ scale: [1, 1.18, 1] }}
							transition={{ duration: 0.45, ease: 'easeOut' }}
						/>
					) : null
				})}
			</DemoMap>

			{answered && !still ? (
				<span
					key={`${cycle}:${step}:ring`}
					className='absolute -translate-x-1/2 -translate-y-1/2'
					style={{
						left: centreOf(review.id)[0],
						top: centreOf(review.id)[1],
					}}
				>
					<HitRing />
				</span>
			) : null}
			{answered ? (
				<LevelChip
					key={`${cycle}:${step}:chip`}
					level={review.next.level}
					point={centreOf(review.id)}
				/>
			) : null}

			<AnimatePresence initial={false}>
				{offering ? (
					<TopSlot key='offer'>
						<OfferCard added={added} />
					</TopSlot>
				) : review ? (
					<TopSlot key={`${cycle}:${step}`}>
						<div className='raised flex items-center gap-3 rounded-[18px] border-2 border-line bg-white px-5 py-3 [--edge-size:5px]'>
							<img
								src={`/flags/${review.id}.svg`}
								alt=''
								className='h-8 rounded-[4px] border border-line'
							/>
							<span className='text-3xl font-black tracking-tight'>
								{demoName(review.id, locale)}
							</span>
						</div>
					</TopSlot>
				) : null}
			</AnimatePresence>

			<div
				className='absolute bottom-5 left-6 flex flex-col font-black text-white'
				style={COUNT_TEXT}
			>
				<span className='text-3xl leading-tight'>
					{getRegionLabel(t, 'europe')}
				</span>
				<motion.span
					key={known}
					className='origin-left tabular-nums'
					initial={still || known === 16 ? false : { scale: 1.3 }}
					animate={{ scale: 1 }}
					transition={POP}
				>
					<span className='text-5xl'>{known}</span>
					<span className='text-3xl'>/{EUROPE_TOTAL}</span>
				</motion.span>
			</div>
		</DemoScreen>
	)
}

function LevelChip({
	level,
	point: [x, y],
}: {
	level: MasteryLevel
	point: readonly [number, number]
}) {
	const { t } = useTranslation()

	return (
		<motion.span
			className={cn(
				'absolute rounded-full border-3 px-3.5 py-1 text-xl font-black whitespace-nowrap',
				level === 'mastered' ? 'text-white' : 'text-ink',
			)}
			style={{
				left: x,
				top: y,
				backgroundColor: MASTERY_FILL[level],
				borderColor: RING_COLORS[level],
				x: '-50%',
			}}
			initial={{ y: '-60%', opacity: 0, scale: 0.6 }}
			animate={{ y: '-170%', opacity: 1, scale: 1 }}
			transition={POP}
		>
			{t(`review.level.${level}`)}
		</motion.span>
	)
}

function TopSlot({ children }: { children: ReactNode }) {
	return (
		<motion.div
			className='absolute inset-x-0 top-5 flex justify-center px-6'
			initial={{ y: -16, opacity: 0 }}
			animate={{ y: 0, opacity: 1 }}
			exit={{ y: -16, opacity: 0 }}
			transition={{ duration: 0.25, ease: 'easeOut' }}
		>
			{children}
		</motion.div>
	)
}

function OfferCard({ added }: { added: boolean }) {
	const { t } = useTranslation()

	return (
		<div className='raised flex w-full max-w-[480px] items-center gap-4 rounded-[18px] border-2 border-line bg-white p-4 text-left [--edge-size:5px]'>
			<CountryCardsIcon className='size-14 shrink-0 drop-shadow-[0_2px_0_var(--color-ink)]' />
			{added ? (
				<p className='flex flex-1 items-center gap-2 text-xl font-extrabold text-grass-700'>
					<Check aria-hidden='true' className='size-6' strokeWidth={3} />
					{t('review.offer.added')}
				</p>
			) : (
				<div className='flex flex-1 flex-col gap-3'>
					<p className='text-xl font-extrabold'>
						{t('review.offer.question', { count: OFFERED.length })}
					</p>
					<div className='flex items-center gap-1'>
						<Button type='button' variant='ocean'>
							{t('review.offer.add')}
						</Button>
						<TextButton type='button'>
							{t('review.offer.notNow')}
						</TextButton>
					</div>
				</div>
			)}
		</div>
	)
}
