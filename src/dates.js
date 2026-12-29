// ==================== DATAS E HORÁRIOS ====================
// Pela hora do aparelho da pessoa:
// - meia-noite (0h às 0h59): os quadros da cozinha já começam com o recado e o vulto
//   aparece na janela do menu bem mais cedo (src/eggs.js);
// - sexta-feira 13: o quadro de pedidos dá defeito bem mais vezes e a luz do menu
//   pisca mais;
// - 31 de outubro: o fundo de Halloween fica de graça na loja (src/shop.js).
const now = () => new Date();

export const isMidnight = () => now().getHours() === 0;
export const isFriday13 = () => now().getDay() === 5 && now().getDate() === 13;
export const isHalloween = () => now().getMonth() === 9 && now().getDate() === 31;
