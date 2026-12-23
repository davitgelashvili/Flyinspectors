// საიტი რამდენიმე დომენზეა (.com, .ge, .co.uk). sitemap, robots, canonical, hreflang და
// Search Console-ის ტოკენი თითოეულ დომენზე საკუთარი უნდა იყოს, ამიტომ მოთხოვნის host-იდან ვადგენთ.
import { headers } from 'next/headers'
import { requestHost } from '@/api/contentApiUrl'

const ALLOWED_HOSTS = ['flyinspectors.com', 'flyinspectors.ge', 'flyinspectors.co.uk']
const FALLBACK_HOST = 'flyinspectors.ge'

// მოთხოვნის დომენი 'www.'-ისა და პორტის გარეშე. უცნობი დომენი (მაგ. ლოკალური ან preview) → .ge
export function getSiteHost() {
  const host = requestHost(headers())
  return ALLOWED_HOSTS.includes(host) ? host : FALLBACK_HOST
}

export function getSiteOrigin() {
  return `https://${getSiteHost()}`
}
