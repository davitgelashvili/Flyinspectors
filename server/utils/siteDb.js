const mongoose = require("mongoose");

// ერთი სერვერი რამდენიმე დომენს ემსახურება. საიტის კონტენტი (გვერდები, ბლოგი, FAQ, მეტა თეგები...) თითო
// დომენს საკუთარ ბაზაში აქვს და ბაზას მოთხოვნის დომენი ირჩევს. აქ ჩამოთვლილ დომენს კონტენტის ბაზა
// გარემოს ცვლადიდან მოდის. ცვლადი თუ არ არის მითითებული, ან ჩამოთვლილი არ არის (.com, .co.uk), დომენი
// ნაგულისხმევ ბაზას (MONGODB_URL) იყენებს. განაცხადები, მომხმარებლები და მეილი ყოველთვის MONGODB_URL-შია.
// იხ. DEPLOY.md.
const SITE_DB_ENV = {
  "flyinspectors.ge": "GE_MONGODB_URL",
};

const connections = new Map(); // დომენი → mongoose.Connection

// "mongodb+srv://user:pass@host/flyinspectors_ge?retryWrites=true" → "flyinspectors_ge".
// სახელის გარეშე Mongo "test" ბაზას იყენებს.
function dbName(url) {
  return decodeURIComponent(String(url).split("?")[0].split("/")[3] || "") || "test";
}

for (const [host, envName] of Object.entries(SITE_DB_ENV)) {
  const url = (process.env[envName] || "").trim();
  if (!url) continue;

  // შეცდომით .com-ის ბაზა რომ მიეთითოს, .ge-ს ადმინი .com-ის კონტენტს შეცვლიდა
  const name = dbName(url);
  if (name === "test" || name === dbName(process.env.MONGODB_URL || "")) {
    console.error(
      `❌ ${envName}: ბაზის სახელი ("${name}") არასწორია ან MONGODB_URL-ისას ემთხვევა — ` +
        `${host} ნაგულისხმევ ბაზას გამოიყენებს. სწორი ფორმა: mongodb+srv://<user>:<pass>@<cluster>/flyinspectors_ge?...`
    );
    continue;
  }

  const conn = mongoose.createConnection(url);
  conn.on("connected", () => console.log(`✅ ${host}: კონტენტის ბაზა ${name}`));
  conn.on("error", (err) => console.error(`❌ ${host}: კონტენტის ბაზის შეცდომა:`, err.message));
  conn.asPromise().catch(() => {}); // შეცდომა "error"-ში უკვე ჩაიწერა
  connections.set(host, conn);
}

// "www.flyinspectors.ge" → "flyinspectors.ge". req.hostname Host ჰედერიდან მოდის, პორტის გარეშე.
function hostOf(req) {
  return String((req && req.hostname) || "").toLowerCase().replace(/^www\./, "");
}

// აქვს თუ არა დომენს საკუთარი კონტენტის ბაზა ამ სერვერზე
function hasOwnContentDb(host) {
  return connections.has(host);
}

// კონტენტის მოდელი მოთხოვნის დომენისთვის: Faq(req).find(...).
// ფუნქციაა და არა მოდელი, რომ კონტროლერში req-ის გარეშე გამოძახება (Faq.find) მაშინვე შეცდომა იყოს და
// ჩუმად ნაგულისხმევ ბაზაზე არ წავიდეს. სკრიპტები (scripts/) მოდელს პირდაპირ იყენებენ.
function siteModel(Model) {
  return (req) => {
    const conn = connections.get(hostOf(req));
    if (!conn) return Model;
    return conn.models[Model.modelName] || conn.model(Model.modelName, Model.schema, Model.collection.collectionName);
  };
}

// ლოგებზე წვდომა არ გვაქვს, ამიტომ კავშირის მდგომარეობა /api/-ის პასუხშია: გადართვისას ჩანს,
// დაუკავშირდა თუ არა .ge თავის ბაზას (არასწორი პაროლი, Atlas-ის Network Access...).
const STATES = ["disconnected", "connected", "connecting", "disconnecting"];
function contentDbStatus(req) {
  const conn = connections.get(hostOf(req));
  return conn ? `own (${STATES[conn.readyState] || conn.readyState})` : "default";
}

module.exports = { siteModel, hasOwnContentDb, hostOf, contentDbStatus, ownContentHosts: () => [...connections.keys()] };
