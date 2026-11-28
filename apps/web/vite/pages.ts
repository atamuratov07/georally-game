import fs from 'node:fs'
import path from 'node:path'
import type { Plugin, Rollup } from 'vite'

const ORIGIN = 'https://georally.world'
const LANGS = ['en', 'ru', 'uz'] as const

type Lang = (typeof LANGS)[number]
type Text = { title: string; description: string }
type Copy = Record<Lang, Text> & { image?: string }
interface PageMeta {
	pages: { path: string; copy: string; noindex?: boolean }[]
	copy: Record<string, Copy>
}

function pageHtml(
	shell: string,
	home: Text,
	lang: Lang,
	page: PageMeta['pages'][number],
	copy: Copy,
): string {
	const text = copy[lang]
	if (/[&<>"]/.test(text.title + text.description)) {
		throw new Error(`page-meta: ${page.path} (${lang}) has &, <, > or "`)
	}
	let html = shell
		.replaceAll(home.title, text.title)
		.replaceAll(home.description, text.description)
	if (page.path.includes(':')) {
		html = html.replace(
			/\s*<link\s+rel="(?:canonical|alternate)"[^>]*>|\s*<meta\s+(?:property="og:url"|name="twitter:url")[^>]*>/g,
			'',
		)
	} else {
		for (const other of LANGS) {
			html = html.replaceAll(
				`${ORIGIN}/${other}/"`,
				`${ORIGIN}/${other}${page.path}"`,
			)
		}
	}
	if (copy.image) {
		html = html.replaceAll(
			`${ORIGIN}/og-${lang}.png`,
			`${ORIGIN}/og/${copy.image}-${lang}.png`,
		)
	}
	if (page.noindex) {
		html = html.replace(
			/(<meta\s+name="robots"\s+content=")[^"]*/,
			'$1noindex, follow',
		)
	}
	return html
}

function sitemap(meta: PageMeta): string {
	const urls = meta.pages
		.filter(page => !page.noindex && !page.path.includes(':'))
		.flatMap(page => {
			const href = (lang: Lang) =>
				`${ORIGIN}/${lang}${page.path === '/' ? '/' : page.path}`
			const links = [
				...LANGS.map(lang => [lang, href(lang)]),
				['x-default', href('en')],
			]
				.map(
					([lang, url]) =>
						`\t\t<xhtml:link rel="alternate" hreflang="${lang}" href="${url}" />`,
				)
				.join('\n')
			return LANGS.map(
				lang => `\t<url>\n\t\t<loc>${href(lang)}</loc>\n${links}\n\t</url>`,
			)
		})
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`
}

/**
 * Writes `pages/<lang>/<path>.html` for every page in `page-meta.json`, so a
 * link preview shows that page's title, description and image. nginx serves
 * them before the locale shell; the app keeps the tab title in step.
 */
export function pages(): Plugin {
	return {
		name: 'page-meta',
		apply: 'build',
		enforce: 'post',
		generateBundle(_, bundle) {
			const meta: PageMeta = JSON.parse(
				fs.readFileSync(
					path.resolve(__dirname, '../src/app/page-meta.json'),
					'utf8',
				),
			)
			for (const lang of LANGS) {
				const shell = String(
					(bundle[`locales/${lang}.html`] as Rollup.OutputAsset).source,
				)
				const home = meta.copy.home[lang]
				if (
					!shell.includes(home.title) ||
					!shell.includes(home.description)
				) {
					throw new Error(
						`page-meta: home copy for ${lang} doesn't match locales/${lang}.html`,
					)
				}
				for (const page of meta.pages) {
					if (page.path === '/') continue
					const file = page.path
						.split('/')
						.filter(segment => !segment.startsWith(':'))
						.join('/')
					this.emitFile({
						type: 'asset',
						fileName: `pages/${lang}${file}.html`,
						source: pageHtml(
							shell,
							home,
							lang,
							page,
							meta.copy[page.copy],
						),
					})
				}
			}
			this.emitFile({
				type: 'asset',
				fileName: 'sitemap.xml',
				source: sitemap(meta),
			})
		},
	}
}
