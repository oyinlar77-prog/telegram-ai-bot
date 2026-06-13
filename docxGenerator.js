import {
  Document,
  Packer,
  Paragraph,
  HeadingLevel,
  AlignmentType,
  TextRun,
} from 'docx';

/**
 * Strukturalangan ma'lumotdan .docx buffer yaratadi.
 * sections: [{ heading, body }]
 */
export async function buildDocx({ title, sections }) {
  const children = [];

  children.push(
    new Paragraph({
      text: title,
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 },
    })
  );

  for (const section of sections) {
    if (section.heading) {
      children.push(
        new Paragraph({
          text: section.heading,
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 200, after: 120 },
        })
      );
    }
    const paragraphs = String(section.body || '').split(/\n+/).filter(Boolean);
    for (const p of paragraphs) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: p, size: 24 })],
          spacing: { after: 120 },
          alignment: AlignmentType.JUSTIFIED,
        })
      );
    }
  }

  const doc = new Document({ sections: [{ children }] });
  return Packer.toBuffer(doc);
}
