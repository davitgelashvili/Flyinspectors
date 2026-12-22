# განლაგება: ორი სერვერი (.com და .ge)

| | .com სერვერი (არსებული) | .ge სერვერი (ახალი) |
|---|---|---|
| დომენი | flyinspectors.com (და ჯერ flyinspectors.co.uk) | flyinspectors.ge |
| API | სრული: განაცხადები, მეილები, მომხმარებლები და ავტორიზაცია + .com-ის კონტენტი | საკუთარი მხოლოდ კონტენტი (`API_MODE=content`); ადმინის დანარჩენი მოთხოვნები .com-ის API-ზე გადადის |
| ბაზა | არსებული | ახალი, მხოლოდ კონტენტისთვის |
| ადმინ პანელი | flyinspectors.com/adminpanel | flyinspectors.ge/adminpanel |
| Node აპი | `server/`, startup `index.js` | `server/`, startup `index.js` |

## როგორ მუშაობს

- ორივე სერვერზე ერთი და იგივე repo და ერთი და იგივე ბილდია (`.next` git-შია). განსხვავება მხოლოდ
  გარემოს ცვლადებშია.
- **კონტენტი ცალ-ცალკეა.** მთავარი გვერდის სექციები, მეტა თეგები, FAQ, ბლოგი, გვერდები, გადამისამართებები,
  რეიტინგი და საკონტაქტო მონაცემები თითო დომენზე საკუთარ ბაზაშია. .ge-ს ადმინში შეყვანილი კონტენტი მხოლოდ
  .ge-ზე ჩანს, .com-ისა — მხოლოდ .com-ზე.
- **განაცხადები, მეილები, ფორმები** (განაცხადი, სტატუსის შემოწმება, საკონტაქტო ფორმა, Meta CAPI) ორივე
  საიტიდან .com-ის API-ზე მიდის (`https://flyinspectors.com/api`). CORS-ში .ge დაშვებულია.
- **მომხმარებლები და შესვლა საერთოა.** .ge-ს ადმინში იგივე ელფოსტითა და პაროლით შედიხარ, რითაც .com-ზე:
  `flyinspectors.ge/api/login` მოთხოვნას .com-ის API-ს გადასცემს, სესიის cookie კი .ge-ს დომენზე იწერება.
  როლები ორივეგან ერთნაირად მოქმედებს (editor ორივე საიტის კონტენტს ცვლის).
- **განაცხადები, კომპანიები, მომხმარებლები და მეილის პაროლი ორივე ადმინში ჩანს** და ორივეგან ერთი და იგივეა:
  .ge-ს ადმინის ეს მოთხოვნები .ge-ს API-დან .com-ის API-ზე გადადის (`server/routes/coreProxy.js`), მონაცემები
  კი მხოლოდ .com-ის ბაზაშია. .ge-ს ადმინიდან დამატებული მომხმარებელი .com-ზეც შედის და პირიქით.
- .ge-ს სერვერზე `JWT_SECRET` და მეილის/reCAPTCHA/Meta-ს გასაღებები არ ინახება: სესიას .com-ის `/me`-ით
  ამოწმებს (პასუხს 30 წამით იმახსოვრებს).
- თუ .com მიუწვდომელია, .ge-ს საიტი ჩვეულებრივად მუშაობს (კონტენტი საკუთარი ბაზიდან მოდის), მაგრამ
  .ge-ს ადმინი (შესვლა, შენახვა, განაცხადები) და განაცხადის ფორმა .com-ის აღდგენამდე არ იმუშავებს.
- flyinspectors.co.uk ისევ .com-ის სერვერზეა და .com-ის კონტენტს აჩვენებს; მისი `/adminpanel` .com-ზე გადადის.

## 1. .ge-ს ბაზა

არსებულ Atlas ანგარიშში, .com-ის იმავე cluster-ში — ახალი ბაზა `flyinspectors_ge`, **ცალკე მომხმარებლით**.
კონტენტი პატარაა (სურათები Cloudinary-შია), ამიტომ ცალკე cluster ან ანგარიში საჭირო არ არის.

1. **Database Access → Add New Database User**: პაროლით; Database User Privileges → Specific Privileges →
   `readWrite`, database: `flyinspectors_ge`. ამ მომხმარებელს .com-ის ბაზაზე (განაცხადები, მომხმარებლები)
   წვდომა არ ექნება. .com-ის არსებულ მომხმარებელს .ge-ზე **ნუ** გამოიყენებ.
2. **Network Access**: დაამატე .ge-ს სერვერის IP.
3. ბაზის წინასწარ შექმნა არ სჭირდება — კონტენტის ასლი შექმნის (ნაწილი 2).
4. მისამართი — .com-ისავე cluster, ახალი მომხმარებელი და ბაზის სახელი (`/flyinspectors_ge` აუცილებელია):
   `mongodb+srv://<ge-user>:<pass>@<cluster>/flyinspectors_ge?retryWrites=true&w=majority`

## 2. .com-ის სერვერი

1. Git pull და Node აპის (`server/`) restart. ახალი ცვლადი არ სჭირდება.
2. კონტენტის პირველი ასლი (.com-ის ამჟამინდელი კონტენტი .ge-ს ბაზაში, რომ .ge ცარიელი არ გამოჩნდეს).
   აქედან ვუშვებთ და არა .ge-ს სერვერიდან, რომ .com-ის ბაზის პაროლი ახალ სერვერზე არ მოხვდეს.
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

## 3. .ge-ს სერვერი

1. cPanel-ში flyinspectors.ge-ს ანგარიში/დომენი და SSL (`flyinspectors.ge` და `www.flyinspectors.ge`).
2. **Git Version Control**: იგივე repo-ს clone.
3. **Setup Node.js App** (როგორც .com-ზე):
   - Node.js version: იგივე, რაც .com-ზე
   - Application mode: Production
   - Application root: `<repo>/server`
   - Application URL: `flyinspectors.ge`
   - Application startup file: `index.js`
   - Environment variables:
     ```
     API_MODE=content
     CORE_API_URL=https://flyinspectors.com/api
     CONTENT_API_URL=https://flyinspectors.ge/api
     MONGODB_URL=<.ge-ს ბაზა>
     ```
     .com-ის `server/.env` აქ **არ** დააკოპირო: იქ .com-ის ბაზა და საიდუმლოებებია.
   - **Run NPM Install**, შემდეგ **Restart**.
4. `flyinspectors/.htaccess`-ის წესები (www → non-www, http → https) დომენის document root-ის `.htaccess`-ში
   ჩასვი, Passenger-ის ბლოკის ზემოთ.
5. DNS-ის გადართვამდე შემოწმება: კომპიუტერის hosts ფაილში `flyinspectors.ge` ახალ IP-ზე მიუთითე და:
   - `https://flyinspectors.ge/api/` → `Welcome to Directions API`
   - საიტი მონაცემებით იტვირთება;
   - `https://flyinspectors.ge/adminpanel` → შედი .com-ის ანგარიშით. განაცხადების სია იგივე უნდა იყოს, რაც
     .com-ის ადმინში. შეცვალე კონტენტი (მაგ. FAQ) — უნდა გამოჩნდეს .ge-ზე და **არა** .com-ზე.
   - შესვლა თუ არ მუშაობს (502), .com-ის სერვერის firewall (Imunify360 / CSF / ModSecurity) .ge-ს სერვერის
     IP-ს ბლოკავს — დაამატე whitelist-ში.

## 4. DNS-ის გადართვა (NS ახალ ჰოსტინგზე)

.ge-ზე ფოსტა არ არის (ფოსტა მხოლოდ .com-ზეა და არ იცვლება), ამიტომ flyinspectors.ge-ს NS მთლიანად ახალ
ჰოსტინგზე გადადის. Search Console-ის .ge-ს ვერიფიკაცია meta თეგითაა (`flyinspectors/app/baseMetadata.js`) და
DNS-ზე არ არის დამოკიდებული.

1. ახალ cPanel-ში დომენის დამატებისას ზონა თავისით იქმნება (`@` და `www` → ახალი IP). შეამოწმე Zone Editor-ში.
2. ძველი ზონის TXT ჩანაწერები გადახედე: თუ იქ `google-site-verification` (Search Console-ის Domain property)
   ან `facebook-domain-verification` (Meta) არის, ახალ ზონაშიც ჩაწერე. სხვა არაფერი გადასატანი არ არის.
3. NS-ის შეცვლამდე საიტი უკვე მზად უნდა იყოს (ნაწილები 1–3: ბაზა, კონტენტის ასლი, hosts-ით შემოწმება).
4. რეგისტრატორთან flyinspectors.ge-ს NS → ახალი ჰოსტინგის ნეიმსერვერები.
5. გავრცელებას 24–48 საათამდე სჭირდება. ამ დროს ვიზიტორების ნაწილი ჯერ ძველ სერვერზე ხვდება, რომელიც .ge-ზე
   .com-ის კონტენტს აჩვენებს. ძველ (.com-ის) სერვერზე `flyinspectors.ge/adminpanel` .com-ის ადმინზე
   გადაგიყვანს — თუ `flyinspectors.ge/adminpanel` გახსნისას მისამართის ზოლში flyinspectors.com გამოჩნდა,
   შენი კომპიუტერი ჯერ ძველ სერვერზე ხვდება: .ge-ს კონტენტისთვის დაელოდე (ან hosts ფაილით ახალ IP-ზე მიუთითე).
   დასრულებულია, როცა `nslookup flyinspectors.ge 8.8.8.8` და `nslookup flyinspectors.ge 1.1.1.1` ორივე ახალ
   IP-ს აბრუნებს.

გადართვის შემდეგ .ge-ზე ტესტური განაცხადი შეავსე: მეილი უნდა მოვიდეს და განაცხადი ორივე ადმინში გამოჩნდეს.

ძველ cPanel-ში flyinspectors.ge (alias/addon) ერთი-ორი კვირა დატოვე (rollback-ისთვის), მერე წაშალე — თორემ
AutoSSL .ge-ს სერტიფიკატის განახლებაზე შეცდომებს გამოიტანს.

## 5. ახალი ვერსიის გაშვება

1. ლოკალურად: `cd flyinspectors && npm run build`, შემდეგ commit (`.next`-ის ჩათვლით) და push.
2. ორივე სერვერზე: git pull → Node აპის restart.

## 6. დაბრუნება (rollback)

NS-ს უკან ნუ შეცვლი (ისევ 24–48 საათი): ახალი ჰოსტინგის Zone Editor-ში `@` და `www`-ის A ჩანაწერი ძველ IP-ზე
დააბრუნე — ეს წუთებში მოქმედებს (თუ TTL დაბალია, მაგ. 300). ამისთვის ძველ cPanel-ში flyinspectors.ge ჯერ
წაშლილი არ უნდა იყოს. ყურადღება: .com-ის სერვერი .ge-ზე .com-ის ბაზის კონტენტს აჩვენებს — .ge-ს ადმინში
გაკეთებული ცვლილებები იქ არ იქნება; `flyinspectors.ge/adminpanel` კი .com-ის ადმინზე გადავა.

## ლოკალურად

`npm run dev` (root-იდან): API 8000-ზე სრულ რეჟიმში, საიტი და ადმინი 3000-ზე. ადმინი `/api`-ს იძახებს, რომელსაც
`next dev` 8000-ზე გადასცემს (`flyinspectors/next.config.js`).

## მომავალში: .co.uk ცალკე

იგივე, რაც .ge-ზე: ახალი ბაზა, `API_MODE=content`, `CONTENT_API_URL=https://flyinspectors.co.uk/api`, და
`server/index.js`-ის `ADMIN_REDIRECT_HOSTS`-იდან `flyinspectors.co.uk`-ის ამოღება.
