const { getRateSection, createRateSection, editRateSection } = require("../controllers/rates");
const { getPages, getPageBySlug, createPage, updatePage, deletePage } = require("../controllers/pages");
const { getPosts, getPostBySlug, createPost, updatePost, deletePost } = require("../controllers/posts");
const { getActiveRedirects, getAllRedirects, createRedirect, updateRedirect, deleteRedirect } = require("../controllers/redirects");
const { getHero, updateHero } = require("../controllers/hero");
const { getOptions, updateOptions } = require("../controllers/options");
const { getHow, updateHow } = require("../controllers/how");
const { getWhy, updateWhy } = require("../controllers/why");
const { getFaqs, createFaq, updateFaq, deleteFaq } = require("../controllers/faq");
const { getMeta, updateMeta } = require("../controllers/meta");
const { getOffices, updateOffices } = require("../controllers/offices");
const { requireAuth, requireRole } = require("../middleware/auth");

// საიტის კონტენტი (SEO): თითო დომენს საკუთარი ბაზა აქვს, რომელსაც მოთხოვნის დომენი ირჩევს (utils/siteDb.js).
// სრულ API-ში ეს როუტები დანარჩენთან ერთადაა; ცალკე სერვერზე (API_MODE=content) მხოლოდ ისინი მუშაობს.
const router = require("express").Router();

/* ── საჯარო: საიტის კონტენტი (მხოლოდ კითხვა) ───────────── */
router.get("/rate", getRateSection);
router.get("/hero", getHero);
router.get("/options", getOptions);
router.get("/how", getHow);
router.get("/why", getWhy);
router.get("/faq", getFaqs);                // ?home=true — მხოლოდ მთავარზე მონიშნულები
router.get("/meta", getMeta);
router.get("/offices", getOffices);
router.get("/pages", getPages);            // ?all=true — ადმინისთვის, გამოუქვეყნებლებთან ერთად
router.get("/pages/:slug", getPageBySlug);
router.get("/posts", getPosts);              // ?page=2&limit=9 — გვერდებად; ?all=true — ადმინს, გამოუქვეყნებლებთან ერთად
router.get("/posts/:slug", getPostBySlug);
router.get("/redirects", getActiveRedirects);   // მხოლოდ ჩართულები — საიტის middleware იყენებს

/* ── კონტენტის მართვა: editor ან admin ─────────────────── */
const editor = [requireAuth, requireRole("editor")];
router.post("/rate", ...editor, createRateSection);
router.put("/rate/id", ...editor, editRateSection);

router.put("/hero", ...editor, updateHero);
router.put("/options", ...editor, updateOptions);
router.put("/how", ...editor, updateHow);
router.put("/why", ...editor, updateWhy);

router.post("/faq", ...editor, createFaq);
router.put("/faq", ...editor, updateFaq);
router.put("/faq/delete", ...editor, deleteFaq);

router.put("/meta", ...editor, updateMeta);
router.put("/offices", ...editor, updateOffices);

router.post("/pages", ...editor, createPage);
router.put("/pages", ...editor, updatePage);
router.put("/pages/delete", ...editor, deletePage);

router.post("/posts", ...editor, createPost);
router.put("/posts", ...editor, updatePost);
router.put("/posts/delete", ...editor, deletePost);

router.get("/redirects/all", ...editor, getAllRedirects);
router.post("/redirects", ...editor, createRedirect);
router.put("/redirects", ...editor, updateRedirect);
router.put("/redirects/delete", ...editor, deleteRedirect);

module.exports = router;
