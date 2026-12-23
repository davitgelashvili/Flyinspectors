// ადმინის API იმავე დომენზეა, სადაც ადმინი. სერვერი კონტენტის ბაზას მოთხოვნის დომენით ირჩევს
// (server/utils/siteDb.js), ამიტომ .ge-ს ადმინი კონტენტს მხოლოდ .ge-ზე ცვლის, სესიის cookie კი ყოველთვის
// საკუთარი დომენისაა. განაცხადები, მომხმარებლები, კომპანიები და მეილის პაროლი ორივე დომენზე საერთოა.
// ლოკალურად /api next.config-ის rewrite-ით ბექზე გადადის.
export const ADMIN_API = '/api'

// ადმინის ყველა მოთხოვნა სესიის cookie-ს უნდა თან წაიღოს.
// httpOnly cookie JavaScript-ით არ იკითხება, ამიტომ credentials: 'include' აუცილებელია.
export default function adminFetch(url, options = {}) {
    return fetch(url, { ...options, credentials: "include" });
}
