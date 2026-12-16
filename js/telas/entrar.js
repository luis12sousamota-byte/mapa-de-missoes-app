// LOGIN SEM SENHA: o aluno digita o e-mail da compra, recebe um código (6 a 8 dígitos, conforme o Supabase)
// e digita o código aqui mesmo, dentro do app.
// (Por que código e não link mágico? No iPhone, o link abre no Safari e não no app instalado.)
//
// Depois do login, quem ainda não tem perfil vai para "Crie seu explorador".

import { icones } from '../componentes/icones.js';
import { esc } from '../componentes/util.js';
import { enviarCodigo, verificarCodigo, salvarPerfil, enviarFoto, meuPerfil } from '../dados.js';
import { EMBLEMAS, avatarHtml } from '../componentes/avatar.js';

export const telaEntrar = {
  html() {
    return `
      <div class="entrada">
        <div style="display:flex;justify-content:center">${icones.escudo(56)}</div>
        <h1 class="titulo" style="font-size:26px;text-align:center">Mapa de Missões</h1>
        <p class="italico" style="text-align:center;font-size:18px;color:var(--suave-2);margin:0">Sua jornada no inglês começa aqui</p>

        <form id="formEmail" class="cartao" style="gap:10px">
          <label for="email"><b>Seu e-mail</b><br><small class="texto-suave">Use o mesmo e-mail da compra.</small></label>
          <input id="email" type="email" inputmode="email" autocomplete="email" required class="campo" placeholder="voce@email.com">
          <button class="botao botao-dourado" type="submit">Receber código</button>
        </form>

        <form id="formCodigo" class="cartao" style="gap:10px" hidden>
          <label for="codigo"><b>Digite o código</b><br><small class="texto-suave" id="avisoEmail"></small></label>
          <input id="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="8" required class="campo campo-codigo" placeholder="código do e-mail">
          <button class="botao botao-dourado" type="submit">Entrar</button>
          <button class="botao" type="button" id="trocarEmail" style="border:none;color:var(--suave)">Usar outro e-mail</button>
        </form>

        <p id="mensagem" class="mensagem" role="alert" hidden></p>
      </div>`;
  },

  ligar(raiz) {
    const $ = (s) => raiz.querySelector(s);
    let email = '';
    const avisar = (texto) => { const m = $('#mensagem'); m.hidden = !texto; m.textContent = texto || ''; };
    const ocupado = (form, sim) => form.querySelectorAll('button, input').forEach((x) => { x.disabled = sim; });

    $('#formEmail').addEventListener('submit', async (e) => {
      e.preventDefault();
      email = $('#email').value;
      avisar('');
      ocupado($('#formEmail'), true);
      const r = await enviarCodigo(email);
      ocupado($('#formEmail'), false);
      if (r === 'ok') {
        $('#formEmail').hidden = true;
        $('#formCodigo').hidden = false;
        $('#avisoEmail').textContent = `Enviamos para ${email}. Confira também a caixa de spam.`;
        $('#codigo').focus();
      } else if (r === 'nao-autorizado') {
        avisar('Este e-mail não está na turma. Confira se é o mesmo da compra ou fale com o Luis no WhatsApp.');
      } else {
        avisar(r);
      }
    });

    $('#formCodigo').addEventListener('submit', async (e) => {
      e.preventDefault();
      avisar('');
      ocupado($('#formCodigo'), true);
      const ok = await verificarCodigo(email, $('#codigo').value);
      ocupado($('#formCodigo'), false);
      if (!ok) { avisar('Código incorreto ou vencido. Confira e tente de novo, ou peça um novo código.'); return; }
      const perfil = await meuPerfil();
      location.hash = perfil ? '#/hoje' : '#/explorador';
    });

    $('#trocarEmail').addEventListener('click', () => { $('#formCodigo').hidden = true; $('#formEmail').hidden = false; avisar(''); });
  }
};

// "CRIE SEU EXPLORADOR": apelido + foto do celular ou um emblema pronto.
// A mesma tela serve para editar o perfil depois (vem do Perfil).
export const telaExplorador = {
  async carregar() { return { perfil: await meuPerfil() }; },

  html(_, { perfil }) {
    const atual = perfil?.avatar || 'icone:bussola';
    return `
      <div class="entrada">
        <h1 class="titulo" style="font-size:24px">${perfil ? 'Editar explorador' : 'Crie seu explorador'}</h1>
        <p class="texto-suave" style="margin:0;font-size:15px">É assim que a turma vai te ver no ranking.</p>

        <form id="formPerfil" class="cartao" style="gap:12px">
          <div style="display:flex;justify-content:center" id="previaAvatar">${avatarHtml(atual, 88)}</div>

          <label for="apelido"><b>Apelido</b> <small class="texto-suave">(de 2 a 20 letras)</small></label>
          <input id="apelido" class="campo" required minlength="2" maxlength="20" value="${esc(perfil?.apelido || '')}" placeholder="Ex.: Rafa_viaja">

          <b>Foto ou emblema</b>
          <div class="emblemas" role="radiogroup" aria-label="Escolha um emblema">
            ${Object.keys(EMBLEMAS).map((n) => `<button type="button" class="emblema" data-avatar="icone:${n}" role="radio" aria-checked="${atual === `icone:${n}`}" aria-label="Emblema ${n}">${avatarHtml(`icone:${n}`, 52)}</button>`).join('')}
          </div>
          <label class="botao" style="cursor:pointer">Usar uma foto do celular
            <input type="file" id="foto" accept="image/*" class="oculto-visual">
          </label>

          <button class="botao botao-dourado" type="submit" style="min-height:54px">${perfil ? 'Salvar' : 'Começar a jornada'}</button>
        </form>
        <p id="mensagem" class="mensagem" role="alert" hidden></p>
      </div>`;
  },

  ligar(raiz, _, { perfil }) {
    const $ = (s) => raiz.querySelector(s);
    let avatar = perfil?.avatar || 'icone:bussola';
    const mostrar = () => { $('#previaAvatar').innerHTML = avatarHtml(avatar, 88); };

    raiz.querySelectorAll('.emblema').forEach((b) => b.addEventListener('click', () => {
      avatar = b.dataset.avatar;
      raiz.querySelectorAll('.emblema').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      mostrar();
    }));

    $('#foto').addEventListener('change', async (e) => {
      const arquivo = e.target.files?.[0];
      if (!arquivo) return;
      $('#previaAvatar').innerHTML = '<span class="texto-suave">Enviando foto…</span>';
      const url = await enviarFoto(arquivo);
      if (url) {
        avatar = url;
        raiz.querySelectorAll('.emblema').forEach((x) => x.setAttribute('aria-checked', 'false'));
      } else {
        $('#mensagem').hidden = false;
        $('#mensagem').textContent = 'Não deu para enviar a foto. Tente outra ou escolha um emblema.';
      }
      mostrar();
    });

    $('#formPerfil').addEventListener('submit', async (e) => {
      e.preventDefault();
      const ok = await salvarPerfil({ apelido: $('#apelido').value, avatar });
      // Primeira vez: mostra as boas-vindas. Editando depois: volta para Hoje.
      if (ok) location.hash = perfil ? '#/hoje' : '#/boasvindas';
      else { $('#mensagem').hidden = false; $('#mensagem').textContent = `Não deu para salvar. Tente de novo. (${salvarPerfil.ultimoErro || 'erro desconhecido'})`; }
    });
  }
};
