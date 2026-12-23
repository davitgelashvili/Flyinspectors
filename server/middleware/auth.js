const jwt = require("jsonwebtoken");
const { CONTENT_ONLY, CORE_API_URL } = require("../utils/apiMode");

const COOKIE_NAME = "fi_session";
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

function signSession(payload) {
    return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "12h" });
}

// API ქვედომენზე გადასვლისას: COOKIE_DOMAIN=.flyinspectors.com. სერვერი სხვა დომენებსაც ემსახურება
// (.ge, .co.uk), რომელთა cookie-ს ბრაუზერი ამ დომენით არ შეინახავდა — მათზე domain არ ეწერება.
function cookieDomain(req) {
    const domain = process.env.COOKIE_DOMAIN;
    if (!domain) return undefined;
    const base = domain.replace(/^\./, "").toLowerCase();
    const host = String((req && req.hostname) || "").toLowerCase();
    return host === base || host.endsWith(`.${base}`) ? domain : undefined;
}

function cookieOptions(req) {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        domain: cookieDomain(req),
        path: "/",
    };
}

function setSessionCookie(res, token) {
    res.cookie(COOKIE_NAME, token, { ...cookieOptions(res.req), maxAge: MAX_AGE_MS });
}

function clearSessionCookie(res) {
    res.clearCookie(COOKIE_NAME, cookieOptions(res.req));
}

function requireLocalAuth(req, res, next) {
    const token = req.cookies && req.cookies[COOKIE_NAME];
    if (!token) return res.status(401).send("Authentication required");

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        return next();
    } catch {
        return res.status(401).send("Invalid or expired session");
    }
}

// კონტენტის API (.ge): სესიას საერთო API ამოწმებს (/me) — JWT_SECRET ამ სერვერზე არ ინახება.
// პასუხი 30 წამით ინახება, რომ ადმინის ყოველ შენახვაზე ზედმეტი მოთხოვნა არ წავიდეს.
const REMOTE_TTL = 30 * 1000;
const remoteSessions = new Map();

async function requireRemoteAuth(req, res, next) {
    const token = req.cookies && req.cookies[COOKIE_NAME];
    if (!token) return res.status(401).send("Authentication required");

    const now = Date.now();
    const cached = remoteSessions.get(token);
    if (cached && cached.until > now) {
        req.user = cached.user;
        return next();
    }

    try {
        const upstream = await fetch(`${CORE_API_URL}/me`, {
            headers: { cookie: `${COOKIE_NAME}=${token}` },
            signal: AbortSignal.timeout(5000),
        });
        if (!upstream.ok) {
            remoteSessions.delete(token);
            return res.status(401).send("Invalid or expired session");
        }

        const me = await upstream.json();
        const user = { sub: String(me._id), role: me.role };

        for (const [key, entry] of remoteSessions) {
            if (entry.until <= now) remoteSessions.delete(key);
        }
        remoteSessions.set(token, { user, until: now + REMOTE_TTL });

        req.user = user;
        return next();
    } catch {
        return res.status(502).send("Auth service unavailable");
    }
}

// გამოსვლისას (routes/coreProxy.js) — რომ გამოსული სესია ქეშიდან აღარ გაიაროს
function forgetRemoteSession(token) {
    if (token) remoteSessions.delete(token);
}

const requireAuth = CONTENT_ONLY ? requireRemoteAuth : requireLocalAuth;

// admin ყველგან გადის — ცალკე ჩამოთვლა არ სჭირდება
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user) return res.status(401).send("Authentication required");
        if (req.user.role === "admin" || roles.includes(req.user.role)) return next();
        return res.status(403).send("Insufficient permissions");
    };
}

module.exports = {
    COOKIE_NAME,
    signSession,
    setSessionCookie,
    clearSessionCookie,
    requireAuth,
    requireRole,
    forgetRemoteSession,
};
