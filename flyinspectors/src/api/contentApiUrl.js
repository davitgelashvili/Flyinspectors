// კონტენტის API — მხოლოდ სერვერის კოდში (გვერდები, middleware, route-ები).
// ერთი სერვერი .com-სა და .ge-ს ემსახურება და კონტენტის ბაზას მოთხოვნის დომენით ირჩევს
// (server/utils/siteDb.js), ამიტომ .ge-ს გვერდები კონტენტს .ge-ს მისამართიდან კითხულობენ, დანარჩენი —
// საერთო API-დან (NEXT_PUBLIC_API_URL). მისამართი განსხვავებულია, ამიტომ Next-ის fetch-კეშიც ცალ-ცალკეა.
// CONTENT_API_URL (სერვერის გარემოს ცვლადი, ბილდში არ იწერება) ყველაფერს ჯობია: ცალკე სერვერი
// (API_MODE=content, იხ. DEPLOY.md). განაცხადები, მეილები და ავტორიზაცია ყოველთვის NEXT_PUBLIC_API_URL-ზეა.
const OWN_CONTENT_HOSTS = ['flyinspectors.ge']

// მოთხოვნის დომენი 'www.'-ისა და პორტის გარეშე; h — Headers (request.headers ან next/headers-ის headers())
export function requestHost(h) {
  const raw = (h?.get('x-forwarded-host') || h?.get('host') || '').split(',')[0]
  return raw.trim().toLowerCase().replace(/:\d+$/, '').replace(/^www\./, '')
}

export function contentApiUrl(h) {
  if (process.env.CONTENT_API_URL) return process.env.CONTENT_API_URL
  const host = requestHost(h)
  return OWN_CONTENT_HOSTS.includes(host) ? `https://${host}/api` : process.env.NEXT_PUBLIC_API_URL
}
