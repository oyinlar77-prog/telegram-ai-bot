import { Bot, InputFile, session } from 'grammy';
import { config } from '../../config/index.js';
import { logger } from '../../infrastructure/logger.js';
import { GeminiService, AllKeysExhaustedError } from '../../services/GeminiService.js';
import { upsertUser, getUser } from '../../repositories/userRepository.js';
import { recordUsage } from '../../repositories/usageRepository.js';
import { checkAccess } from '../../usecases/limitService.js';
import {
  generatePpt,
  generateDoc,
  generateTest,
} from '../../usecases/contentGenerator.js';
import { mainMenu, difficultyMenu, backMenu } from './keyboards.js';

const SERVICE_TITLES = {
  PPT: '\ud83d\udcca PPT Tayyorlash',
  REFERAT: '\ud83d\udcdd Referat Yozish',
  MUSTAQIL: '\ud83d\udcda Mustaqil Ish Yozish',
  ESSE: '\u270d\ufe0f Esse Yozish',
  TEST: '\u2705 Test Tuzish',
};

const DOC_TYPES = new Set(['REFERAT', 'MUSTAQIL', 'ESSE']);

export function createBot() {
  const bot = new Bot(config.botToken);
  const gemini = new GeminiService();

  bot.use(session({ initial: () => ({ service: null, step: null, topic: null }) }));

  // /start (referral param bilan)
  bot.command('start', async (ctx) => {
    const payload = ctx.match; // referral: foydalanuvchi id
    const u = ctx.from;
    await upsertUser({
      id: u.id,
      username: u.username,
      firstName: u.first_name,
      referredBy: payload ? Number(payload) : null,
    });
    ctx.session = { service: null, step: null, topic: null };
    await ctx.reply(
      `Assalomu alaykum, ${u.first_name}! \ud83d\udc4b\n\nQuyidagi xizmatlardan birini tanlang:`,
      { reply_markup: mainMenu() }
    );
  });

  bot.command('referral', async (ctx) => {
    const link = `https://t.me/${config.botUsername}?start=${ctx.from.id}`;
    const me = await getUser(ctx.from.id);
    await ctx.reply(
      `\ud83d\udd17 Sizning referral havolangiz:\n${link}\n\nTaklif qilganlaringiz: ${me?.referral_count ?? 0} ta`
    );
  });

  bot.callbackQuery('menu', async (ctx) => {
    ctx.session = { service: null, step: null, topic: null };
    await ctx.editMessageText('Xizmatni tanlang:', { reply_markup: mainMenu() });
    await ctx.answerCallbackQuery();
  });

  // Xizmat tanlandi -> mavzu so'raladi
  bot.callbackQuery(/^svc:(.+)$/, async (ctx) => {
    const service = ctx.match[1];
    ctx.session = { service, step: 'topic', topic: null };
    await ctx.editMessageText(
      `${SERVICE_TITLES[service]}\n\n\u270f\ufe0f Mavzuni kiriting:`,
      { reply_markup: backMenu() }
    );
    await ctx.answerCallbackQuery();
  });

  // Qiyinlik (faqat test)
  bot.callbackQuery(/^diff:(.+)$/, async (ctx) => {
    if (ctx.session.service !== 'TEST' || ctx.session.step !== 'difficulty') {
      return ctx.answerCallbackQuery();
    }
    ctx.session.difficulty = ctx.match[1];
    ctx.session.step = 'count';
    await ctx.editMessageText('\ud83d\udd22 Nechta test kerak? (masalan: 10)');
    await ctx.answerCallbackQuery();
  });

  // Matnli kiritishlar (mavzu, son, sahifa)
  bot.on('message:text', async (ctx) => {
    const s = ctx.session;
    if (!s.service) {
      return ctx.reply('Iltimos, menyudan xizmat tanlang:', { reply_markup: mainMenu() });
    }
    const text = ctx.message.text.trim();

    if (s.step === 'topic') {
      s.topic = text;
      if (s.service === 'PPT') {
        s.step = 'count';
        return ctx.reply('\ud83d\udd22 Nechta slayd kerak? (masalan: 8)');
      }
      if (s.service === 'TEST') {
        s.step = 'difficulty';
        return ctx.reply('Qiyinlik darajasini tanlang:', { reply_markup: difficultyMenu() });
      }
      // doc turlari
      s.step = 'pages';
      return ctx.reply(`\ud83d\udcc4 Necha sahifa? (1-${config.maxPages})`);
    }

    if (s.step === 'count' || s.step === 'pages') {
      const num = parseInt(text, 10);
      if (Number.isNaN(num) || num < 1) {
        return ctx.reply('Iltimos, to\'g\'ri son kiriting.');
      }
      return runGeneration(ctx, gemini, num);
    }
  });

  bot.catch((err) => {
    logger.error({ err: err.error }, 'Bot xatosi');
  });

  return bot;
}

async function runGeneration(ctx, gemini, num) {
  const s = ctx.session;
  const userId = ctx.from.id;

  // Limit / pullik tekshiruvi
  const access = await checkAccess(userId, s.service);
  if (!access.allowed) {
    ctx.session = { service: null, step: null, topic: null };
    return ctx.reply(`\u26d4\ufe0f ${access.reason}`, { reply_markup: mainMenu() });
  }

  const waiting = await ctx.reply('\u23f3 Tayyorlanmoqda, biroz kuting...');

  try {
    let result;
    if (s.service === 'PPT') {
      result = await generatePpt(gemini, { topic: s.topic, slidesCount: num });
    } else if (s.service === 'TEST') {
      result = await generateTest(gemini, { topic: s.topic, count: num, difficulty: s.difficulty });
    } else if (DOC_TYPES.has(s.service)) {
      result = await generateDoc(gemini, { type: s.service, topic: s.topic, pages: num });
    }

    await ctx.replyWithDocument(new InputFile(result.buffer, result.filename));
    await recordUsage({
      userId,
      serviceKey: s.service,
      topic: s.topic,
      meta: { num, difficulty: s.difficulty },
    });
    await ctx.api.deleteMessage(ctx.chat.id, waiting.message_id).catch(() => {});
    await ctx.reply('\u2705 Tayyor!', { reply_markup: mainMenu() });
  } catch (err) {
    await ctx.api.deleteMessage(ctx.chat.id, waiting.message_id).catch(() => {});
    if (err instanceof AllKeysExhaustedError) {
      await ctx.reply(
        '\u26a0\ufe0f Hozircha barcha AI kalitlari limitga tushgan. Iltimos, keyinroq urinib ko\'ring.',
        { reply_markup: mainMenu() }
      );
    } else {
      logger.error({ err }, 'Generatsiya xatosi');
      await ctx.reply('\u274c Xatolik yuz berdi. Qayta urinib ko\'ring.', { reply_markup: mainMenu() });
    }
  } finally {
    ctx.session = { service: null, step: null, topic: null };
  }
}
