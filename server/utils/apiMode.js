// ერთი კოდი, ორი სერვერი (იხ. DEPLOY.md):
//   .com — სრული API (ნაგულისხმევი): განაცხადები, მეილები, მომხმარებლები და ავტორიზაცია + .com-ის კონტენტი.
//   .ge  — API_MODE=content: მხოლოდ .ge-ს კონტენტი საკუთარი ბაზიდან. შესვლას და მომხმარებლის
//          შემოწმებას საერთო API აკეთებს (CORE_API_URL, მაგ. https://flyinspectors.com/api).
const CONTENT_ONLY = process.env.API_MODE === "content";
const CORE_API_URL = (process.env.CORE_API_URL || "").replace(/\/+$/, "");

if (CONTENT_ONLY && !CORE_API_URL) {
    throw new Error("API_MODE=content requires CORE_API_URL (e.g. https://flyinspectors.com/api)");
}

module.exports = { CONTENT_ONLY, CORE_API_URL };
