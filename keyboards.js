import { InlineKeyboard } from 'grammy';

export function mainMenu() {
  return new InlineKeyboard()
    .text('\ud83d\udcca PPT Tayyorlash', 'svc:PPT').row()
    .text('\ud83d\udcdd Referat Yozish', 'svc:REFERAT').row()
    .text('\ud83d\udcda Mustaqil Ish Yozish', 'svc:MUSTAQIL').row()
    .text('\u270d\ufe0f Esse Yozish', 'svc:ESSE').row()
    .text('\u2705 Test Tuzish', 'svc:TEST');
}

export function difficultyMenu() {
  return new InlineKeyboard()
    .text('Oson', 'diff:OSON')
    .text("O'rtacha", 'diff:ORTACHA')
    .text('Qiyin', 'diff:QIYIN');
}

export function backMenu() {
  return new InlineKeyboard().text('\u2b05\ufe0f Asosiy menyu', 'menu');
}
