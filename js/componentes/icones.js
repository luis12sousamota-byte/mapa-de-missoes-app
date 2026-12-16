// Ícones do app, desenhados em SVG (linhas finas, sem emojis).
// Cada função devolve o texto do SVG para ser colocado dentro do HTML das telas.
// "aria-hidden" faz o leitor de tela ignorar o desenho (o texto ao lado já explica).

const svg = (conteudo, tamanho = 22, extra = '') =>
  `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${conteudo}</svg>`;

export const icones = {
  // barra de navegação
  hoje: (t) => svg('<path d="M12 3c2 3 4 4.5 4 8a4 4 0 01-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-7z"/><path d="M5 21l14-3M19 21L5 18"/>', t, 'stroke="currentColor"'),
  trilha: (t) => svg('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>', t, 'stroke="currentColor"'),
  ranking: (t) => svg('<path d="M7 4h10v5a5 5 0 01-10 0z"/><path d="M7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4M12 14v4M8 21h8"/>', t, 'stroke="currentColor"'),
  estudo: (t) => svg('<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5"/>', t, 'stroke="currentColor"'),
  barril: (t) => svg('<ellipse cx="12" cy="5" rx="6" ry="2"/><path d="M6 5c-1 5-1 9 0 14M18 5c1 5 1 9 0 14"/><ellipse cx="12" cy="19" rx="6" ry="2"/><path d="M5.5 10h13M5.5 14h13"/>', t, 'stroke="currentColor"'),

  // outros
  escudo: (t = 24, cor = '#C9A24A') => svg('<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>', t, `stroke="${cor}"`),
  raio: (t = 20) => svg('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', t, 'stroke="#E08A5B"'),
  som: (t = 18) => svg('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 010 6"/>', t, 'stroke="#8FC1A0"'),
  cadeado: (t = 18, cor = '#A8916C') => svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>', t, `stroke="${cor}"`),
  check: (t = 18, cor = '#1E1611') => svg('<path d="M5 12l5 5 9-10"/>', t, `stroke="${cor}" stroke-width="2.4"`),
  fechar: (t = 22) => svg('<path d="M6 6l12 12M18 6L6 18"/>', t, 'stroke="#E2C27A" stroke-width="2"'),
  voltar: (t = 20, cor = '#FFFFFF') => svg('<path d="M15 6l-6 6 6 6"/>', t, `stroke="${cor}" stroke-width="2"`),
  linkExterno: (t = 14) => svg('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>', t, 'stroke="#C9A24A" stroke-width="2"'),
  play: (t = 20, cor = '#54656F') => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="${cor}" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>`,
  pausa: (t = 20, cor = '#54656F') => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="${cor}" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>`,
  enviar: (t = 20, cor = '#54656F') => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="${cor}" aria-hidden="true"><path d="M3 20l18-8L3 4v6l12 2-12 2z"/></svg>`,
  microfone: (t = 22) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="#FFFFFF"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" stroke="#FFFFFF" stroke-width="2" fill="none"/></svg>`,
  parar: (t = 20) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="#FFFFFF"/></svg>`,
  tiques: () => `<svg width="16" height="11" viewBox="0 0 16 11" fill="none" stroke="#53BDEB" stroke-width="1.6" aria-hidden="true"><path d="M1 6l3 3 6-7M6 9l1 1 6-8"/></svg>`,
  estrela: (t = 10, cor = '#FFE7A8') => `<svg width="${t}" height="${t}" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0l1.2 3.8L10 5 6.2 6.2 5 10 3.8 6.2 0 5l3.8-1.2z" fill="${cor}"/></svg>`,

  // o foguinho do streak (chama em degradê)
  chama: () => `<svg class="chama" width="26" height="30" viewBox="0 0 30 34" aria-hidden="true">
      <defs><linearGradient id="gradChama" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#D9481F"/><stop offset=".6" stop-color="#F28C28"/><stop offset="1" stop-color="#FFD36B"/></linearGradient></defs>
      <path d="M15 2c3 6 10 10 10 19a10 10 0 01-20 0c0-5 3-8 5-10 0 4 2 6 4 6-1-6 0-10 1-15z" fill="url(#gradChama)"/>
      <path d="M15 18c2 3 4 4 4 8a4 4 0 01-8 0c0-2 1-3 2-4 0 1 1 2 2 2 0-2 0-4 0-6z" fill="#FFE9A8"/></svg>`
};

// Retratos ilustrados dos personagens (os mesmos dos mockups).
export function retrato(personagem, tamanho = 38) {
  const id = `rt${personagem}${tamanho}`;
  if (personagem === 'leo') {
    return `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 40 40" role="img" aria-label="Leo"><defs><clipPath id="${id}"><circle cx="20" cy="20" r="20"/></clipPath></defs><g clip-path="url(#${id})"><rect width="40" height="40" fill="#E8D9B8"/><path d="M6 40c1-8 7-11 14-11s13 3 14 11z" fill="#6B4E2E"/><path d="M17 26h6v5h-6z" fill="#C98E64"/><ellipse cx="20" cy="18.5" rx="7.5" ry="8.5" fill="#D9A27A"/><path d="M12 16c0-6 4-9 8-9s8 3 8 9c-2-2-5-3-8-3s-6 1-8 3z" fill="#2B1D14"/><circle cx="17" cy="19" r="1" fill="#2B1D14"/><circle cx="23" cy="19" r="1" fill="#2B1D14"/><path d="M17.3 22.8c1.6 1.4 3.8 1.4 5.4 0" stroke="#8A4A30" stroke-width="1.2" fill="none" stroke-linecap="round"/></g></svg>`;
  }
  return `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 40 40" role="img" aria-label="Emma"><defs><clipPath id="${id}"><circle cx="20" cy="20" r="20"/></clipPath></defs><g clip-path="url(#${id})"><rect width="40" height="40" fill="#CFE3DD"/><path d="M6 40c1-8 7-11 14-11s13 3 14 11z" fill="#2F5D62"/><path d="M17 26h6v5h-6z" fill="#EDBE9C"/><path d="M9 21c-1-10 4-15 11-15s12 5 11 15c-1 5-2 8-4 9l-1-10H14l-1 10c-2-1-3-4-4-9z" fill="#8B4A2B"/><ellipse cx="20" cy="19" rx="7.5" ry="9" fill="#F3C9A8"/><path d="M12.5 16c2-5 6-6 9-6 3 0 5 2 6 5-4 0-9-1-11-3-1 2-2 3-4 4z" fill="#8B4A2B"/><circle cx="17" cy="19" r="1" fill="#3B2A20"/><circle cx="23" cy="19" r="1" fill="#3B2A20"/><path d="M17.3 23.2c1.6 1.4 3.8 1.4 5.4 0" stroke="#A4553A" stroke-width="1.2" fill="none" stroke-linecap="round"/></g></svg>`;
}
