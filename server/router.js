const { login, logout, me, updateMe } = require("./controllers/auth");
const { register, getUsers, createUser, updateUser, deleteUser } = require("./controllers/users");
const {
  createClient,
  getClient,
  getClientsByCompanyId,
  getClientByDateTime,
  getID,
  getClientByUserId,
  editStatus,
  deleteClient,
} = require("./controllers/clients");
const { getCompany, createCompany, deleteCompany } = require("./controllers/companies");
const { getServices, createService, editServices } = require("./controllers/services");
const { getContactList, createContact, editContactList } = require("./controllers/contactList");
const { getConditions, createConditions, editConditions } = require("./controllers/conditions");
const { emailSend } = require("./controllers/email");
const { clientSendEmail } = require("./controllers/clientSendEmail");
const { contact } = require("./controllers/contact");
const { pageView } = require("./controllers/capi");
const { getMailPassword, updateMailPassword, testMailPassword } = require("./controllers/mailSettings");
const { requireAuth, requireRole } = require("./middleware/auth");
const { requireRecaptcha } = require("./middleware/recaptcha");
const { getRecaptchaConfig } = require("./controllers/recaptcha");
const { CONTENT_ONLY } = require("./utils/apiMode");
const { contentDbStatus } = require("./utils/siteDb");
const contentRoutes = require("./routes/content");
const coreProxy = require("./routes/coreProxy");

const router = require("express").Router();

// მეორე ხაზი — ამ დომენის კონტენტის ბაზა: "own (connected)" — საკუთარი, "default" — MONGODB_URL (utils/siteDb.js)
router.get("/", (req, res) => {
  res.type("text/plain").send(`Welcome to Directions API\ncontent DB: ${contentDbStatus(req)}`);
});

if (CONTENT_ONLY) {
  // .ge: საკუთარია მხოლოდ კონტენტი; შესვლა და ადმინის განაცხადები/მომხმარებლები/კომპანიები/მეილის
  // პაროლი საერთო (.com-ის) API-ზე გადადის — routes/coreProxy.js
  router.use(coreProxy);
} else {
  /* ── სესია და რეგისტრაცია ──────────────────────────────── */
  router.post("/register", register);   // საჯარო — role ყოველთვის "user"
  router.post("/login", login);
  router.post("/logout", logout);
  router.get("/me", requireAuth, me);
  router.put("/me", requireAuth, updateMe);   // საკუთარი მონაცემები, role-ის გარეშე

  /* ── ძველი საიტის სექციები (ახალი საიტი არ იყენებს) ─────── */
  const editor = [requireAuth, requireRole("editor")];
  router.get("/services", getServices);
  router.get("/contactlist", getContactList);
  router.get("/conditions", getConditions);
  router.post("/services", ...editor, createService);
  router.put("/services/id", ...editor, editServices);
  router.post("/contactlist", ...editor, createContact);
  router.put("/contactlist", ...editor, editContactList);
  router.post("/conditions", ...editor, createConditions);
  router.put("/conditions", ...editor, editConditions);

  /* ── საჯარო: მომხმარებლის ფორმები ──────────────────────── */
  // ფრონტი აქედან იღებს reCAPTCHA-ს საიტის გასაღებს (საიდუმლო არ არის)
  router.get("/recaptcha", getRecaptchaConfig);

  // reCAPTCHA v3 — ტოკენი ფრონტიდან მოდის; action-ის სახელები აქ და
  // flyinspectors/src/utils/recaptcha.js-ში იდენტური უნდა იყოს.
  // RECAPTCHA_SECRET_KEY-ის გარეშე შემოწმება გამოტოვდება (იხ. middleware).
  router.post("/client", requireRecaptcha("claim_submit"), createClient);           // განაცხადის შევსება
  router.post("/id", getID);                      // სტატუსის შემოწმება (მხოლოდ status)
  router.post("/contact", requireRecaptcha("contact_submit"), contact);             // საკონტაქტო ფორმა
  router.post("/email", requireRecaptcha("claim_notify"), emailSend);               // განაცხადის შეტყობინება გუნდს
  router.post("/sendtoclient", requireRecaptcha("claim_receipt"), clientSendEmail); // განაცხადის ნომერი კლიენტს
  router.post("/capi/pageview", pageView);        // Meta CAPI: PageView სერვერიდან (პიქსელის დუბლი)

  /* ── განაცხადები: მხოლოდ admin ─────────────────────────── */
  const adminOnly = [requireAuth, requireRole()];
  router.get("/client", ...adminOnly, getClient);
  router.get("/client/:userId", ...adminOnly, getClientByUserId);   // სრული ჩანაწერი (/id საჯაროა — მხოლოდ status)
  router.get("/clientbycompany", ...adminOnly, getClientsByCompanyId);
  router.post("/datetime", ...adminOnly, getClientByDateTime);
  router.put("/client/id", ...adminOnly, editStatus);
  router.put("/delete", ...adminOnly, deleteClient);

  /* ── მომხმარებლების მართვა: მხოლოდ admin ───────────────── */
  router.get("/users", ...adminOnly, getUsers);
  router.post("/users", ...adminOnly, createUser);
  router.put("/users", ...adminOnly, updateUser);
  router.put("/users/delete", ...adminOnly, deleteUser);

  /* ── კომპანიები (განაცხადების რეფერალი): მხოლოდ admin ──── */
  router.get("/company", ...adminOnly, getCompany);
  router.post("/company", ...adminOnly, createCompany);
  router.put("/company/delete", ...adminOnly, deleteCompany);

  /* ── მეილის აპლიკაციის პაროლი: მხოლოდ admin ─────────────── */
  router.get("/mailpassword", ...adminOnly, getMailPassword);
  router.put("/mailpassword", ...adminOnly, updateMailPassword);
  router.post("/mailpassword/test", ...adminOnly, testMailPassword);
}

/* ── საიტის კონტენტი: ამ სერვერის საკუთარი ბაზიდან ─────── */
router.use(contentRoutes);

module.exports = router;
