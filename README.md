# Telegram AI Bot + Admin Panel

O'zbek tilidagi Telegram bot: AI yordamida **PPT, Referat, Mustaqil ish, Esse va Test** tayyorlaydi.
Qo'shimcha: EJS asosidagi **Admin Web Panel** (JWT auth), kunlik limit, pullik/bepul xizmatlar,
narxlar, referral tizimi va foydalanish statistikasi.

## Texnologiyalar

- **Node.js 20+**, ES Modules
- **grammY** (Telegram bot)
- **Express + EJS** (Admin panel) + **JWT** (autentifikatsiya)
- **PostgreSQL** (`pg`)
- **Google Gemini** (`gemini-3.5-flash`) - bir nechta API key bilan avtomatik rotation
- **docx** (Word fayllar), **pptxgenjs** (PPTX fayllar)
- **pino** (logging)
- Clean Architecture, Docker (Railway-ready)

## Loyiha strukturasi

```
src/
  config/                 # konfiguratsiya (env)
  infrastructure/
    db/                   # pool, schema.sql, migrate
    logger.js
  repositories/           # users, services, usage (DB qatlami)
  services/               # GeminiService, docx/pptx generatorlari
  usecases/               # limit, content generatsiya logikasi
  presentation/
    bot/                  # grammY bot, inline keyboard, state flow
    web/                  # Express routes, JWT auth, EJS views
  index.js                # bot + web serverni birga ishga tushiradi
Dockerfile
.env.example
```

## Environment Variables

`.env.example` faylga qarang. Asosiylari:

| O'zgaruvchi        | Tavsif |
|--------------------|--------|
| `BOT_TOKEN`        | Telegram bot tokeni (@BotFather) |
| `GEMINI_API_KEYS`  | 1 tadan 10 tagacha Gemini API key, vergul bilan: `k1,k2,k3` |
| `DATABASE_URL`     | PostgreSQL ulanish satri |
| `JWT_SECRET`       | Admin token uchun maxfiy kalit |
| `ADMIN_ID`         | Admin Telegram ID (default `7595247253`) |
| `ADMIN_USERNAME`   | Admin panel login |
| `ADMIN_PASSWORD`   | Admin panel parol (oddiy matn yoki bcrypt hash `$2...`) |
| `BOT_USERNAME`     | Referral havola uchun bot username (@ siz) |
| `PORT`             | Web port (Railway avtomatik beradi) |

## Gemini key rotation

`GEMINI_API_KEYS` massiv sifatida ishlaydi. Joriy key limitga (429 / quota) tushsa,
`GeminiService` avtomatik keyingi keyga o'tadi. Barcha keylar tugasa, foydalanuvchiga
"barcha kalitlar limitga tushgan" degan xabar yuboriladi.

## Mahalliy ishga tushirish

```bash
cp .env.example .env   # qiymatlarni to'ldiring
npm install
npm run migrate        # DB jadvallarini yaratadi
npm start
```

Admin panel: `http://localhost:3000/admin`

## Docker bilan

```bash
docker build -t telegram-ai-bot .
docker run --env-file .env -p 3000:3000 telegram-ai-bot
```

## Railway'ga deploy

1. Railway'da **New Project > Deploy from GitHub/GitLab repo** orqali shu reponi ulang.
2. **Add Plugin > PostgreSQL** qo'shing. Railway `DATABASE_URL` ni avtomatik beradi.
3. **Variables** bo'limida quyidagilarni qo'shing: `BOT_TOKEN`, `GEMINI_API_KEYS`,
   `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `BOT_USERNAME`, `ADMIN_ID`.
   (`PORT` ni Railway o'zi beradi.)
4. Railway `Dockerfile` ni aniqlab, avtomatik build qiladi va `node src/index.js` ni ishga tushiradi.
   Birinchi ishga tushishda migratsiya avtomatik bajariladi.
5. Bot long-polling rejimida ishlaydi, alohida webhook sozlash shart emas.

## REST API (admin)

| Method | Endpoint              | Tavsif |
|--------|-----------------------|--------|
| POST   | `/api/login`          | `{username,password}` -> `{token}` |
| GET    | `/api/stats`          | umumiy statistika |
| GET    | `/api/users`          | foydalanuvchilar |
| GET    | `/api/services`       | xizmatlar |
| PATCH  | `/api/services/:key`  | xizmatni yangilash (`is_paid`,`price`,`daily_limit`) |
| GET    | `/api/history`        | foydalanish tarixi |

Barcha `/api/*` (login'dan tashqari) `Authorization: Bearer <token>` talab qiladi.

## Bot buyruqlari

- `/start` - asosiy menyu (inline keyboard). Referral: `/start <user_id>`
- `/referral` - shaxsiy referral havola va taklif qilinganlar soni
