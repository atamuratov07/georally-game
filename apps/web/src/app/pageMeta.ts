import { matchPath } from 'react-router-dom'
import meta from './page-meta.json'

type Segment = 'en' | 'ru' | 'uz'

export function pageTitle(segment: string, pathname: string): string {
	const page =
		meta.pages.find(entry => matchPath({ path: entry.path }, pathname)) ??
		meta.pages[0]
	return meta.copy[page.copy as keyof typeof meta.copy][segment as Segment]
		.title
}
