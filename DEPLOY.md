# განლაგება: .com და .ge ერთ სერვერზე

| | .com | .ge |
|---|---|---|
| დომენი | flyinspectors.com (და flyinspectors.co.uk) | flyinspectors.ge |
| სერვერი და Node აპი | ერთი და იგივე: .com-ის cPanel, `server/`, startup `index.js` | ← იგივე |
| კონტენტის ბაზა | `MONGODB_URL` (არსებული) | `GE_MONGODB_URL` (`flyinspectors_ge`) |
| განაცხადები, მეილები, მომხმარებლები | `MONGODB_URL`, ორივე დომენისთვის საერთო | ← იგივე |
| ადმინ პანელი | flyinspectors.com/adminpanel | flyinspectors.ge/adminpanel |

## როგორ მუშაობს

- ორივე დომენს ერთი Node აპი ემსახურება. flyinspectors.ge cPanel-ში ისე რჩება, როგორც არის, DNS არ იცვლება.
- **კონტენტის ბაზას მოთხოვნის დომენი ირჩევს** (`server/utils/siteDb.js`): flyinspectors.ge (www-ით ან მის გარეშე)
  → `GE_MONGODB_URL`, ყველა სხვა დომენი (.com, .co.uk) → `MONGODB_URL`. კონტენტია მთავარი გვერდის სექციები, მეტა
  თეგები, FAQ, ბლოგი, გვერდები, გადამისამართებები, რეიტინგი და საკონტაქტო მონაცემები. .ge-ს ადმინში შეყვანილი
  კონტენტი მხოლოდ .ge-ზე ჩანს, .com-ისა — მხოლოდ .com-ზე.
- საიტის გვერდები კონტენტს საკუთარი დომენის API-დან კითხულობენ (`flyinspectors/src/api/contentApiUrl.js`):
  .ge — `https://flyinspectors.ge/api`, დანარჩენი — `https://flyinspectors.com/api`.
- **განაცხადები, მეილები, ფორმები, მომხმარებლები, კომპანიები და მეილის პაროლი** `MONGODB_URL`-შია და ორივე
  ადმინში ერთნაირად ჩანს. .ge-ს ადმინში იგივე ელფოსტითა და პაროლით შედიხარ, რითაც .com-ზე; სესია თითო
  დომენზე ცალკეა (თითოეულზე ცალკე შედიხარ). როლები ორივეგან ერთნაირად მოქმედებს.
- `GE_MONGODB_URL` თუ არ არის მითითებული ან არასწორია (ბაზის სახელის გარეშე, ან .com-ის ბაზის სახელით), .ge
  .com-ის კონტენტს აჩვენებს და `flyinspectors.ge/adminpanel` .com-ის ადმინზე გადადის — რომ .ge-ს ადმინიდან
  .com-ის კონტენტი შემთხვევით არ შეიცვალოს.
- `https://<დომენი>/api/` მეორე ხაზზე წერს, რომელ ბაზას იყენებს ეს დომენი: `content DB: own (connected)` —
  საკუთარს, `content DB: default` — `MONGODB_URL`-ს. ლოგებზე წვდომა არ გვაქვს, ამიტომ შემოწმება აქედანაა.
- flyinspectors.co.uk .com-ის კონტენტს აჩვენებს; მისი `/adminpanel` .com-ზე გადადის.

## 1. .ge-ს ბაზა

არსებულ Atlas ანგარიშში, .com-ის იმავე cluster-ში — ახალი ბაზა `flyinspectors_ge`, **ცალკე მომხმარებლით**.
კონტენტი პატარაა (სურათები Cloudinary-შია), ამიტომ ცალკე cluster ან ანგარიში საჭირო არ არის.

1. **Database Access → Add New Database User**: პაროლით; Database User Privileges → Specific Privileges →
   `readWrite`, database: `flyinspectors_ge`. ამ მომხმარებელს .com-ის ბაზაზე (განაცხადები, მომხმარებლები)
   წვდომა არ ექნება.
2. **Network Access**: არაფერი ემატება — .com-ის სერვერის IP უკვე დაშვებულია. თუ ახალი ჰოსტინგის IP
   დაამატე, წაშალე.
3. ბაზის წინასწარ შექმნა არ სჭირდება — კონტენტის ასლი შექმნის (ნაწილი 2).
4. მისამართი — .com-ისავე cluster, ახალი მომხმარებელი და ბაზის სახელი (`/flyinspectors_ge` აუცილებელია,
   მის გარეშე სერვერი მისამართს არ მიიღებს):
   `mongodb+srv://<ge-user>:<pass>@<cluster>/flyinspectors_ge?retryWrites=true&w=majority`

## 2. ჩართვა

1. **DNS**: flyinspectors.ge ამ (.com-ის) სერვერზე უნდა მიუთითებდეს. თუ NS ახალ ჰოსტინგზე უკვე გადართე,
   რეგისტრატორთან ძველზე დააბრუნე და გავრცელებას დაელოდე (24–48 სთ): .ge-ს გვერდები კონტენტს
   `https://flyinspectors.ge/api`-დან იღებენ, ანუ სერვერმა .ge საკუთარ თავზე უნდა იპოვოს. ძველ cPanel-ში
   flyinspectors.ge და მისი SSL **არ** წაშალო.
2. **Git pull და Node აპის restart.** `GE_MONGODB_URL`-მდე ყველაფერი ისე მუშაობს, როგორც ადრე, ამიტომ ეს
   ნაბიჯი უსაფრთხოა.
3. **კონტენტის პირველი ასლი** (.com-ის ამჟამინდელი კონტენტი .ge-ს ბაზაში, რომ .ge ცარიელი არ გამოჩნდეს).
   cPanel-ის Terminal-ში, Node აპის გვერდზე მოცემული `source .../bin/activate` ბრძანების შემდეგ:
   ```
   cd <repo>/server
   MONGODB_URL="<.ge-ს ბაზა>" SOURCE_MONGODB_URL="<.com-ის ბაზა>" node scripts/copyContent.js
   ```
   პირველი ხაზი უნდა იყოს `წყარო: <.com-ის ბაზა> → სამიზნე: flyinspectors_ge`. თუ სწორია, იგივე ბრძანება
   ბოლოში `--apply`-ით გაუშვი. კოპირდება მხოლოდ კონტენტი; განაცხადები და მომხმარებლები .com-ის ბაზაში რჩება.
   უკვე შევსებულ კოლექციას სკრიპტი არ ეხება, ამიტომ განმეორებით გაშვება უსაფრთხოა.
   (`MONGODB_URL` თუ გამოგრჩა, სკრიპტი .env-იდან .com-ის ბაზას აიღებს, დაინახავს, რომ წყარო და სამიზნე ერთია,
   და არაფერს შეცვლის.)
4. **Setup Node.js App** → .com-ის აპი → Environment variables → დაამატე
   `GE_MONGODB_URL` = `<.ge-ს ბაზა>` → Save → **Restart**.
5. **შემოწმება**:
   - `https://flyinspectors.ge/api/` → მეორე ხაზი `content DB: own (connected)`.
     - `connecting` ან `disconnected` (restart-იდან ნახევარი წუთის შემდეგაც) — მომხმარებელი, პაროლი ან
       cluster-ის მისამართი არასწორია.
     - `default` — ცვლადი არ ჩაიწერა, ან მისამართს ბაზის სახელი (`/flyinspectors_ge`) აკლია.
   - `https://flyinspectors.com/api/` → `content DB: default`.
   - `https://flyinspectors.ge/adminpanel` .com-ზე აღარ გადადის. შედი .com-ის ანგარიშით: განაცხადების სია იგივე
     უნდა იყოს, რაც .com-ის ადმინში. შეცვალე კონტენტი (მაგ. FAQ) — უნდა გამოჩნდეს .ge-ზე და **არა** .com-ზე.
   - .ge-ზე ტესტური განაცხადი შეავსე: მეილი უნდა მოვიდეს და განაცხადი ორივე ადმინში გამოჩნდეს.

## 3. ახალი ვერსიის გაშვება

1. ლოკალურად: `cd flyinspectors && npm run build`, შემდეგ commit (`.next`-ის ჩათვლით) და push.
2. სერვერზე: git pull → Node აპის restart.

## 4. დაბრუნება (rollback)

Node აპის Environment variables-იდან `GE_MONGODB_URL` წაშალე → Restart. .ge ისევ .com-ის კონტენტს აჩვენებს,
`flyinspectors.ge/adminpanel` კი .com-ის ადმინზე გადადის. .ge-ს ბაზა ხელუხლებელი რჩება: ცვლადის დაბრუნებისას
.ge-ს კონტენტი ისევ გამოჩნდება.

## ლოკალურად

`npm run dev` (root-იდან): API 8000-ზე, საიტი და ადმინი 3000-ზე. ადმინი `/api`-ს იძახებს, რომელსაც `next dev`
8000-ზე გადასცემს (`flyinspectors/next.config.js`). localhost .com-ის კონტენტს (`MONGODB_URL`) აჩვენებს.
.ge-ს API-ს შესამოწმებლად `server/.env`-ში `GE_MONGODB_URL` ჩაწერე და მოთხოვნას დომენი მიუთითე:
`curl -H "Host: flyinspectors.ge" http://localhost:8000/api/faq`.

## მომავალში

- **.co.uk საკუთარი კონტენტით**: `server/utils/siteDb.js`-ის `SITE_DB_ENV`-ში
  `"flyinspectors.co.uk": "UK_MONGODB_URL"`, `flyinspectors/src/api/contentApiUrl.js`-ის `OWN_CONTENT_HOSTS`-ში
  `flyinspectors.co.uk`; შემდეგ ბაზა, კონტენტის ასლი და ცვლადი — როგორც .ge-ზე (ნაწილები 1–2). ადმინის
  გადამისამართება თავისით მოიხსნება.
- **.ge ცალკე სერვერზე**: კოდი ამასაც უჭერს მხარს. ახალ სერვერზე Node აპის ცვლადები: `API_MODE=content`,
  `CORE_API_URL=https://flyinspectors.com/api`, `CONTENT_API_URL=https://flyinspectors.ge/api`,
  `MONGODB_URL=<.ge-ს ბაზა>` (.com-ის `server/.env` იქ **არ** დააკოპირო). შესვლა, განაცხადები და მომხმარებლები
  მაშინ .com-ის API-ზე გადადის (`server/routes/coreProxy.js`). ჰოსტინგს გამავალი 27017 (Atlas) და 443 პორტი
  უნდა ჰქონდეს ღია, Atlas-ის Network Access-ში კი ახალი IP უნდა დაემატოს. DNS-ის გადართვის შემდეგ .com-ის აპიდან
  `GE_MONGODB_URL` წაშალე.
