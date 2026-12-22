const express = require("express");
const { CORE_API_URL } = require("../utils/apiMode");
const { COOKIE_NAME, forgetRemoteSession } = require("../middleware/auth");

// კონტენტის API-ზე (.ge) საერთო ფუნქციები .com-ის API-ზე გადადის: შესვლა/გამოსვლა/პროფილი და ადმინის
// განყოფილებები, რომლებიც .com-ის ბაზაშია (განაცხადები, კომპანიები, მომხმარებლები, მეილის პაროლი).
// ადმინი მათ საკუთარ დომენზე იძახებს (/api/...), რომ სესიის cookie ამ დომენზე დაიწეროს და წავიდეს:
// სხვა დომენის (.com-ის) cookie-ს ბრაუზერი .ge-ს ადმინიდან არ გაგზავნიდა.
// უფლებებს (admin) .com-ის API თვითონ ამოწმებს. Set-Cookie უცვლელად ბრუნდება, Domain-ის გარეშე —
// cookie მხოლოდ ამ დომენისაა.
// საჯარო ფორმები (განაცხადი, მეილი, კონტაქტი) აქ არ არის: საიტი მათ პირდაპირ .com-ის API-ს უგზავნის.
function setCookies(upstream) {
    if (typeof upstream.headers.getSetCookie === "function") return upstream.headers.getSetCookie();
    const single = upstream.headers.get("set-cookie");
    return single ? [single] : [];
}

async function forward(req, res) {
    const token = req.cookies && req.cookies[COOKIE_NAME];
    if (req.path === "/logout") forgetRemoteSession(token);
    try {
        // req.url — query-ს ჩათვლით (მაგ. /client?page=2&limit=5)
        const upstream = await fetch(`${CORE_API_URL}${req.url}`, {
            method: req.method,
            headers: {
                "Content-Type": "application/json",
                ...(token && { cookie: `${COOKIE_NAME}=${token}` }),
            },
            body: req.method === "GET" ? undefined : JSON.stringify(req.body ?? {}),
            redirect: "manual",
            // მეილის პაროლის შემოწმება სატესტო წერილს აგზავნის — ამიტომ ლიმიტი გრძელია
            signal: AbortSignal.timeout(30000),
        });

        const cookies = setCookies(upstream).map((c) => c.replace(/;\s*domain=[^;]*/gi, ""));
        if (cookies.length) res.setHeader("Set-Cookie", cookies);
        const type = upstream.headers.get("content-type");
        if (type) res.setHeader("Content-Type", type);

        return res.status(upstream.status).send(Buffer.from(await upstream.arrayBuffer()));
    } catch {
        return res.status(502).send("Main API (flyinspectors.com) unavailable");
    }
}

const router = express.Router();

/* ── სესია ─────────────────────────────────────────────── */
router.post("/login", forward);
router.post("/logout", forward);
router.get("/me", forward);
router.put("/me", forward);   // ადმინის "ჩემი მონაცემები"

/* ── განაცხადები ───────────────────────────────────────── */
router.get("/client", forward);
router.get("/client/:userId", forward);
router.get("/clientbycompany", forward);
router.post("/datetime", forward);
router.put("/client/id", forward);
router.put("/delete", forward);

/* ── მომხმარებლები ─────────────────────────────────────── */
router.get("/users", forward);
router.post("/users", forward);
router.put("/users", forward);
router.put("/users/delete", forward);

/* ── კომპანიები ────────────────────────────────────────── */
router.get("/company", forward);
router.post("/company", forward);
router.put("/company/delete", forward);

/* ── მეილის აპლიკაციის პაროლი ──────────────────────────── */
router.get("/mailpassword", forward);
router.put("/mailpassword", forward);
router.post("/mailpassword/test", forward);

module.exports = router;
