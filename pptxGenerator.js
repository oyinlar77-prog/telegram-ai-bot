import PptxGenJS from 'pptxgenjs';

const PRIMARY = '1F4E79';
const ACCENT = '2E75B6';
const LIGHT = 'F2F6FB';

/**
 * slides: [{ title, bullets: [string] }]
 * Titul slayd va xulosa slaydi qo'shiladi.
 */
export async function buildPptx({ topic, slides }) {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';

  // Titul slayd
  const title = pptx.addSlide();
  title.background = { color: PRIMARY };
  title.addText(topic, {
    x: 0.5, y: 2.2, w: 12.3, h: 1.5,
    fontSize: 40, bold: true, color: 'FFFFFF', align: 'center',
  });
  title.addText('AI tomonidan tayyorlangan taqdimot', {
    x: 0.5, y: 3.8, w: 12.3, h: 0.6,
    fontSize: 18, color: 'D6E4F0', align: 'center',
  });

  // Asosiy slaydlar
  for (const s of slides) {
    const slide = pptx.addSlide();
    slide.background = { color: LIGHT };
    slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 1.1, fill: { color: ACCENT } });
    slide.addText(s.title || '', {
      x: 0.5, y: 0.2, w: 12.3, h: 0.7, fontSize: 26, bold: true, color: 'FFFFFF',
    });
    const bullets = (s.bullets || []).map((b) => ({ text: b, options: { bullet: true } }));
    slide.addText(bullets.length ? bullets : [{ text: '' }], {
      x: 0.7, y: 1.4, w: 12, h: 5.5, fontSize: 18, color: '333333', valign: 'top',
    });
  }

  // Xulosa slaydi
  const end = pptx.addSlide();
  end.background = { color: PRIMARY };
  end.addText('Xulosa', {
    x: 0.5, y: 2.5, w: 12.3, h: 1, fontSize: 36, bold: true, color: 'FFFFFF', align: 'center',
  });
  end.addText('E\u2019tiboringiz uchun rahmat!', {
    x: 0.5, y: 3.8, w: 12.3, h: 0.8, fontSize: 22, color: 'D6E4F0', align: 'center',
  });

  const data = await pptx.write({ outputType: 'nodebuffer' });
  return data;
}
