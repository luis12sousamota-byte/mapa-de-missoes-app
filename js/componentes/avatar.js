// Foto de perfil: ou uma foto enviada pelo aluno, ou um dos emblemas prontos (sem emojis).
// No banco, o avatar é guardado como "icone:bussola" ou como o endereço da foto.

import { esc } from './util.js';

export const EMBLEMAS = {
  escudo: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  bussola: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  chama: '<path d="M12 3c2 3 5 5 5 10a5 5 0 01-10 0c0-3 2-4 3-6 0 2 1 3 2 3 0-3-1-5 0-7z"/>',
  coroa: '<path d="M4 8l4 4 4-7 4 7 4-4-2 11H6z"/><path d="M6 19h12"/>',
  estrela: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z"/>',
  montanha: '<path d="M3 20l6-10 4 6 3-4 5 8z"/><path d="M14 6a2 2 0 100-.1"/>',
  livro: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5M9 7h6"/>',
  ancora: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M5 13a7 7 0 0014 0M8 10h8"/>'
};

export function avatarHtml(avatar, tamanho = 46) {
  const estilo = `width:${tamanho}px;height:${tamanho}px;border-radius:50%;border:2px solid #C9A24A;background:#3A2A1D;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0`;
  if (avatar && !String(avatar).startsWith('icone:')) {
    return `<span style="${estilo}"><img src="${esc(avatar)}" alt="" style="width:100%;height:100%;object-fit:cover"></span>`;
  }
  const nome = String(avatar || 'icone:escudo').replace('icone:', '');
  const desenho = EMBLEMAS[nome] || EMBLEMAS.escudo;
  const t = Math.round(tamanho * 0.52);
  return `<span style="${estilo}"><svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="#C9A24A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${desenho}</svg></span>`;
}
