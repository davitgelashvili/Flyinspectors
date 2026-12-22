// კონტენტის API ამ სერვერისთვის — მხოლოდ სერვერის კოდში (გვერდები, middleware, route-ები).
// .ge-ს სერვერზე საკუთარია: CONTENT_API_URL სერვერის გარემოს ცვლადია და ბილდში არ იწერება, ამიტომ
// ერთი ბილდი ორივე სერვერზე მუშაობს. .com-ზე და ლოკალურად — საერთო API (NEXT_PUBLIC_API_URL).
// განაცხადები, მეილები და ავტორიზაცია ყოველთვის საერთო API-ზეა (NEXT_PUBLIC_API_URL).
export const CONTENT_API_URL = process.env.CONTENT_API_URL || process.env.NEXT_PUBLIC_API_URL
