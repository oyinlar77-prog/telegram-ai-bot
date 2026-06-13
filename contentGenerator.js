import { config } from '../config/index.js';
import { buildDocx } from '../services/docxGenerator.js';
import { buildPptx } from '../services/pptxGenerator.js';

/**
 * Bu usecase AI (GeminiService) yordamida kontent yaratadi va
 * tegishli faylni (docx/pptx) buffer ko'rinishida qaytaradi.
 */

function clampPages(pages) {
  const n = Number(pages) || 5;
  return Math.min(Math.max(n, 1), config.maxPages);
}

// ---------- PPT ----------
export async function generatePpt(gemini, { topic, slidesCount }) {
  const count = Math.min(Math.max(Number(slidesCount) || 8, 3), 30);
  const prompt = `Sen taqdimot (PPT) tuzuvchi mutaxassissan. "${topic}" mavzusida ${count} ta slayd uchun struktura yarat.
Faqat JSON qaytar, boshqa matn yozma. Format:
{"slides":[{"title":"slayd sarlavhasi","bullets":["punkt 1","punkt 2","punkt 3"]}]}
Har bir slaydda 3-5 ta qisqa bullet bo'lsin. O'zbek tilida yoz.`;
  const json = await gemini.generateJson(prompt);
  const slides = Array.isArray(json.slides) ? json.slides : [];
  const buffer = await buildPptx({ topic, slides });
  return { buffer, filename: `${safeName(topic)}.pptx` };
}

// ---------- Referat / Mustaqil ish / Esse ----------
const DOC_PROFILES = {
  REFERAT: {
    label: 'Referat',
    structure: 'Mundarija, Kirish, Asosiy qism (bir nechta bo\'lim), Xulosa, Adabiyotlar ro\'yxati',
  },
  MUSTAQIL: {
    label: 'Mustaqil ish',
    structure: 'Kirish, Asosiy qism (bir nechta bo\'lim), Xulosa, Foydalanilgan adabiyotlar',
  },
  ESSE: {
    label: 'Esse',
    structure: 'Kirish, Asosiy fikrlar va dalillar, Xulosa',
  },
};

export async function generateDoc(gemini, { type, topic, pages }) {
  const profile = DOC_PROFILES[type];
  const p = clampPages(pages);
  const prompt = `Sen akademik yozuvchisan. "${topic}" mavzusida ${profile.label} yoz.
Taxminan ${p} sahifa hajmda, batafsil va mazmunli bo'lsin.
Quyidagi struktura bo'lsin: ${profile.structure}.
Faqat JSON qaytar, boshqa matn yozma. Format:
{"title":"...","sections":[{"heading":"bo'lim nomi","body":"to'liq matn, abzatslar \\n bilan ajratilgan"}]}
O'zbek tilida yoz.`;
  const json = await gemini.generateJson(prompt);
  const buffer = await buildDocx({
    title: json.title || topic,
    sections: Array.isArray(json.sections) ? json.sections : [],
  });
  return { buffer, filename: `${safeName(topic)}.docx` };
}

// ---------- Test ----------
const DIFFICULTY = { OSON: 'oson', ORTACHA: "o'rtacha", QIYIN: 'qiyin' };

export async function generateTest(gemini, { topic, count, difficulty }) {
  const n = Math.min(Math.max(Number(count) || 10, 1), 50);
  const level = DIFFICULTY[difficulty] || "o'rtacha";
  const prompt = `Sen test tuzuvchi mutaxassissan. "${topic}" mavzusida ${n} ta ko'p variantli test tuz.
Qiyinlik darajasi: ${level}.
Faqat JSON qaytar. Format:
{"questions":[{"q":"savol","options":["A variant","B variant","C variant","D variant"],"answer":"A"}]}
Har savolda 4 ta variant bo'lsin. O'zbek tilida yoz.`;
  const json = await gemini.generateJson(prompt);
  const questions = Array.isArray(json.questions) ? json.questions : [];

  const sections = [];
  questions.forEach((item, i) => {
    const opts = (item.options || [])
      .map((o, idx) => `${String.fromCharCode(65 + idx)}) ${o}`)
      .join('\n');
    sections.push({ heading: `${i + 1}. ${item.q}`, body: opts });
  });
  // Javoblar kaliti
  const key = questions.map((item, i) => `${i + 1}. ${item.answer}`).join('   ');
  sections.push({ heading: 'Javoblar kaliti', body: key });

  const buffer = await buildDocx({
    title: `Test: ${topic} (${level})`,
    sections,
  });
  return { buffer, filename: `test_${safeName(topic)}.docx` };
}

function safeName(s) {
  return String(s)
    .toLowerCase()
    .replace(/[^a-z0-9\u0400-\u04ff]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'fayl';
}
