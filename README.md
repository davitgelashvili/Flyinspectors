# FlyInspectors

- `flyinspectors/` — Next.js საიტი (საჯარო გვერდები + ადმინ პანელი `/adminpanel`)
- `server/` — Express + MongoDB API (მეილები, განაცხადები, მომხმარებლები, კონტენტი) და Next-ის გაშვება
- `tourclaimcom/` — ცალკე, ძველი პროექტი

ლოკალურად:

```
npm install
cd server && npm install
cd ../flyinspectors && npm install
cd .. && npm run dev
```

სერვერებზე განლაგება (.com და .ge — თითოეულს საკუთარი ადმინი და კონტენტის ბაზა; განაცხადები, მეილები და
ავტორიზაცია — .com-ის საერთო API): [DEPLOY.md](DEPLOY.md)
