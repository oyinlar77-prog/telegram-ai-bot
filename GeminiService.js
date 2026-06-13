import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config/index.js';
import { logger } from '../infrastructure/logger.js';

/**
 * GeminiService - bir nechta API key bilan ishlaydi.
 * Agar joriy key limitga tushsa (429 / quota), avtomatik keyingi keyga o'tadi.
 * Barcha keylar tugasa AllKeysExhaustedError tashlanadi.
 */
export class AllKeysExhaustedError extends Error {
  constructor() {
    super('Barcha Gemini API keylar limitga tushdi.');
    this.name = 'AllKeysExhaustedError';
  }
}

function isQuotaError(err) {
  const msg = (err && (err.message || String(err))) || '';
  const status = err && (err.status || err.statusCode);
  return (
    status === 429 ||
    /quota|rate limit|429|resource has been exhausted|exceeded/i.test(msg)
  );
}

export class GeminiService {
  constructor(apiKeys = config.geminiApiKeys, modelName = config.geminiModel) {
    this.apiKeys = apiKeys;
    this.modelName = modelName;
    this.currentIndex = 0;
  }

  _modelFor(index) {
    const genAI = new GoogleGenerativeAI(this.apiKeys[index]);
    return genAI.getGenerativeModel({ model: this.modelName });
  }

  /**
   * Matn generatsiya qiladi. Key rotation bilan.
   */
  async generate(prompt) {
    let attempts = 0;
    const total = this.apiKeys.length;
    while (attempts < total) {
      const index = this.currentIndex;
      try {
        const model = this._modelFor(index);
        const result = await model.generateContent(prompt);
        return result.response.text();
      } catch (err) {
        if (isQuotaError(err)) {
          logger.warn({ keyIndex: index }, 'Gemini key limitga tushdi, keyingisiga o\'tilyapti');
          this.currentIndex = (this.currentIndex + 1) % total;
          attempts += 1;
          continue;
        }
        logger.error({ err }, 'Gemini xatosi (limit emas)');
        throw err;
      }
    }
    throw new AllKeysExhaustedError();
  }

  /**
   * JSON kutilgan javoblar uchun yordamchi (markdown fence ni tozalaydi).
   */
  async generateJson(prompt) {
    const text = await this.generate(prompt);
    const cleaned = text
      .replace(/^```(json)?/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned);
  }
}
