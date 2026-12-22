// ადმინის API იმავე დომენზეა, სადაც ადმინი: .com-ზე — საერთო API, .ge-ზე — .ge-ს კონტენტის API
// (შესვლა, განაცხადები, მომხმარებლები, კომპანიები და მეილის პაროლი იქიდან საერთო API-ზე გადადის —
// server/routes/coreProxy.js). ასე სესიის cookie ყოველთვის საკუთარი დომენისაა და .ge-ს ადმინი კონტენტს
// მხოლოდ .ge-ზე ცვლის. ლოკალურად /api next.config-ის rewrite-ით ბექზე გადადის.
export const ADMIN_API = '/api'

// ადმინის ყველა მოთხოვნა სესიის cookie-ს უნდა თან წაიღოს.
// httpOnly cookie JavaScript-ით არ იკითხება, ამიტომ credentials: 'include' აუცილებელია.
export default function adminFetch(url, options = {}) {
    return fetch(url, { ...options, credentials: "include" });
}
