/**
 * .ge-ს ახალი ბაზის პირველი შევსება: კონტენტის ასლი .com-ის ბაზიდან.
 *
 * .ge-ს კონტენტი საკუთარ ბაზაშია. ახალი ბაზა ცარიელია და საიტიც ცარიელი გამოჩნდებოდა, ამიტომ
 * ერთხელ ვაკოპირებთ .com-ის ამჟამინდელ კონტენტს — მერე ორივე საიტი თავის ადმინში ცალ-ცალკე იცვლება.
 * კოპირდება მხოლოდ კონტენტი (გვერდები, ბლოგი, FAQ, მეტა თეგები...). განაცხადები, მომხმარებლები,
 * კომპანიები და მეილის პარამეტრები .com-ის ბაზაში რჩება.
 * სამიზნე ბაზაში უკვე შევსებული კოლექცია არ იცვლება, ამიტომ განმეორებითი გაშვება უსაფრთხოა.
 *
 * გაშვება server/-დან (იხ. DEPLOY.md, ნაწილი 2). სამიზნე — MONGODB_URL (.ge-ს ბაზა), წყარო — SOURCE_MONGODB_URL:
 *   MONGODB_URL="<.ge-ს ბაზა>" SOURCE_MONGODB_URL="<.com-ის ბაზა>" node scripts/copyContent.js           # მხოლოდ აჩვენებს
 *   MONGODB_URL="<.ge-ს ბაზა>" SOURCE_MONGODB_URL="<.com-ის ბაზა>" node scripts/copyContent.js --apply
 */
const path = require("path");
const mongoose = require("mongoose");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

// მოდელები მხოლოდ კოლექციების სახელებისთვისაა — ინდექსებს და კოლექციებს ეს სკრიპტი თვითონ ქმნის
mongoose.set("autoIndex", false);
mongoose.set("autoCreate", false);

const CONTENT_MODELS = [
    "heroModal",
    "optionsModal",
    "howModal",
    "whyModal",
    "officesModal",
    "faqModal",
    "metaModal",
    "pageModal",
    "postModal",
    "redirectModal",
    "rateSectionModel",
].map((file) => require(`../jsonModels/${file}`));

const BATCH = 500;

async function copyCollection(name, source, target, apply) {
    const from = source.collection(name);
    const to = target.collection(name);
    const total = await from.countDocuments();
    const existing = await to.countDocuments();

    if (existing) return console.log(`  ${name.padEnd(10)} სამიზნეში უკვე ${existing} ჩანაწერია — გამოვტოვე`);
    if (!total) return console.log(`  ${name.padEnd(10)} წყაროში ცარიელია — გამოვტოვე`);
    console.log(`  ${name.padEnd(10)} ${total} ჩანაწერი${apply ? " — კოპირდება" : ""}`);
    if (!apply) return;

    // ინდექსები ჯერ: slug/path/key-ის უნიკალურობა ახალ ბაზაშიც დაცული უნდა იყოს
    const indexes = await from.indexes().catch(() => []);
    for (const { key, name: indexName, v, ns, ...options } of indexes) {
        if (indexName !== "_id_") await to.createIndex(key, { name: indexName, ...options });
    }

    let batch = [];
    for await (const doc of from.find()) {
        batch.push(doc);
        if (batch.length === BATCH) {
            await to.insertMany(batch, { ordered: true });
            batch = [];
        }
    }
    if (batch.length) await to.insertMany(batch, { ordered: true });
}

async function main() {
    const apply = process.argv.includes("--apply");
    const sourceUrl = process.env.SOURCE_MONGODB_URL;
    const targetUrl = process.env.MONGODB_URL;

    if (!sourceUrl) throw new Error('SOURCE_MONGODB_URL არ არის მითითებული (.com-ის ბაზა): SOURCE_MONGODB_URL="..." node scripts/copyContent.js');
    if (!targetUrl) throw new Error("MONGODB_URL არ არის server/.env-ში (.ge-ს ბაზა)");
    if (sourceUrl.trim() === targetUrl.trim()) throw new Error("წყარო და სამიზნე ერთი და იგივე ბაზაა");

    const source = await mongoose.createConnection(sourceUrl).asPromise();
    const target = await mongoose.createConnection(targetUrl).asPromise();
    console.log(`წყარო: ${source.db.databaseName} → სამიზნე: ${target.db.databaseName}${apply ? "" : " (მხოლოდ შემოწმება — ცვლილებისთვის --apply)"}`);

    try {
        for (const Model of CONTENT_MODELS) {
            await copyCollection(Model.collection.collectionName, source.db, target.db, apply);
        }
        console.log(apply ? "დასრულდა." : "არაფერი შეცვლილა.");
    } finally {
        await source.close();
        await target.close();
    }
}

main().catch((e) => {
    console.error(e.message || e);
    process.exit(1);
});
