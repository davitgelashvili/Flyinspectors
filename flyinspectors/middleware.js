import { NextResponse } from 'next/server'
import { LOCALES, localeFromHost } from '@/i18n/locales'
import { contentApiUrl } from '@/api/contentApiUrl'

const REDIRECTS_TTL = 10 * 1000

// ადმინში (გადამისამართებები) შექმნილი 301/302 წესები. middleware-ს ბაზასთან პირდაპირ წვდომა არ აქვს,
// ამიტომ API-დან ვკითხულობთ და 10 წამით ვიმახსოვრებთ (ცვლილება მაქსიმუმ ~10 წამში ამოქმედდება).
// სია ფონზე ახლდება (stale-while-revalidate): გვერდზე გადასვლა API-ს პასუხს არასოდეს ელოდება.
// მხოლოდ პირველად ჩატვირთვაზე ველოდებით (მოკლე ლიმიტით), რომ პირველი მოთხოვნაც არ გამოგვრჩეს.
// API-ს მიუწვდომლობისას ბოლო ცნობილი სია რჩება, საიტი კი ჩვეულებრივად მუშაობს.
// გადამისამართებები კონტენტია: თითო დომენს საკუთარი სია აქვს, ამიტომ კეშიც API-ს მისამართზეა მიბმული.
const redirectCaches = new Map() // API-ს მისამართი → { at, loaded, map, refreshing }

function refreshRedirects(apiUrl, cache, timeout) {
  if (!cache.refreshing) {
    cache.refreshing = fetch(`${apiUrl}/redirects`, { signal: AbortSignal.timeout(timeout) })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status))
        const list = await res.json()
        Object.assign(cache, { at: Date.now(), loaded: true, map: new Map(list.map((r) => [r.from, r])) })
      })
      .catch(() => {
        // შეცდომისას ბოლო სია რჩება; ხელახლა ვცდით TTL-ის ნახევარში
        Object.assign(cache, { at: Date.now() - REDIRECTS_TTL / 2, loaded: true })
      })
      .finally(() => {
        cache.refreshing = null
      })
  }
  return cache.refreshing
}

async function getRedirects(request, event) {
  const apiUrl = contentApiUrl(request.headers)
  if (!apiUrl) return new Map()

  let cache = redirectCaches.get(apiUrl)
  if (!cache) {
    cache = { at: 0, loaded: false, map: new Map(), refreshing: null }
    redirectCaches.set(apiUrl, cache)
  }
  if (Date.now() - cache.at < REDIRECTS_TTL) return cache.map

  if (!cache.loaded) {
    await refreshRedirects(apiUrl, cache, 800)
  } else {
    event.waitUntil(refreshRedirects(apiUrl, cache, 3000))
  }
  return cache.map
}

// ენის prefix-ის გარეშე: "/ka/old-page" → { locale: "ka", rest: "/old-page" }
function splitLocale(pathname) {
  const locale = LOCALES.find((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))
  return locale ? { locale, rest: pathname.slice(locale.length + 1) || '/' } : { locale: null, rest: pathname }
}

export async function middleware(request, event) {
  const { pathname } = request.nextUrl

  // ერთი redirect პირდაპირ სწორ მისამართზე (ჯაჭვის გარეშე):
  //  /En/About-Us → /en/about-us  — ზედა რეგისტრი არ ქმნის დუბლს
  //  /page////, //page, /page/ → /page — ზედმეტი და ბოლო '/' იხსნება
  // %XX-ის (ქართული slug) ციფრებს არ ვეხებით, თორემ redirect ციკლში გადავარდებოდა.
  // ბოლო '/'-ის ჩაშენებული redirect next.config-ში გამორთულია (skipTrailingSlashRedirect).
  const normalized = pathname
    .replace(/%[0-9a-f]{2}|[A-Z]/gi, (m) => (m[0] === '%' ? m : m.toLowerCase()))
    .replace(/\/{2,}/g, '/')
    .replace(/(.)\/$/, '$1')
  if (normalized !== pathname) {
    // new URL და არა nextUrl.clone(): NextURL ბოლო '/'-ს უკან აბრუნებს
    return NextResponse.redirect(new URL(normalized + request.nextUrl.search, request.url), 308)
  }

  // ადმინში მითითებული გადამისამართება (301/302): ძველი მისამართი → ახალი.
  // წესი "/old-page" მუშაობს ენის prefix-ითაც და მის გარეშეც; "/ka/old-page" მხოლოდ ზუსტად ამ ენაზე.
  const { locale, rest } = splitLocale(pathname)
  const redirects = await getRedirects(request, event)
  if (redirects.size) {
    const rule = redirects.get(pathname) || (locale && redirects.get(rest))
    if (rule) {
      const external = /^https?:\/\//i.test(rule.to)
      // ახალი მისამართი ენის გარეშეა → მომხმარებლის (ან დომენის) ენას ვუმატებთ, რომ ორმაგი გადამისამართება არ მოხდეს
      const addLocale = !external && !splitLocale(rule.to).locale
      const prefix = locale || localeFromHost(request.headers.get('host') || '')
      const target = addLocale ? `/${prefix}${rule.to === '/' ? '' : rule.to}` : rule.to
      const destination = new URL(target, request.url)
      if (!external && !target.includes('?')) destination.search = request.nextUrl.search
      return NextResponse.redirect(destination, rule.type === 302 ? 302 : 301)
    }
  }

  if (locale) return NextResponse.next()

  // ენის prefix-ის გარეშე მოსული მისამართი დომენის ენაზე გადადის: flyinspectors.ge/ → /ka/.
  // 308 და არა ჩაშენებული 307: 307 დროებითია და Google canonical სიგნალს სრულად არ გადასცემს,
  // ხოლო მთავარ გვერდზე ყველა გარე ბმული სწორედ ამ გადამისამართებას გადის.
  // 308 (და არა 301) ზემოთ მდგარი ნორმალიზაციის გადამისამართების იდენტურია და მეთოდსაც ინახავს.
  const defaultLocale = localeFromHost(request.headers.get('host') || '')
  const url = request.nextUrl.clone()
  url.pathname = `/${defaultLocale}${pathname === '/' ? '' : pathname}`
  return NextResponse.redirect(url, 308)
}

// სტატიკური ფაილები (სურათი, ფონტი, css/js...) middleware-ს არ გადის; დანარჩენი — "old.html", "index.php" და
// მისთანები — გადის, რომ ადმინის გადამისამართებამ მათაც გადაამისამართოს.
export const config = {
  matcher: [
    '/((?!_next|adminpanel|api|fonts|.*\.(?:ico|png|jpe?g|gif|svg|webp|avif|css|js|map|txt|xml|json|woff2?|ttf|otf|eot|mp4|webm|pdf)$).*)',
  ],
}
