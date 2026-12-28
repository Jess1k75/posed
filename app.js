// Navegação entre telas, pesquisa e eventos
const $ = seletor => document.querySelector(seletor);
let urls = [];
let versaoTela = 0;
let cronometro;

// Impede que um texto digitado vire código HTML
const limpar = texto => String(texto).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Ignora maiúsculas e acentos na pesquisa
const normalizar = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function criarUrl(arquivo) { // endereço temporário só para exibir; o que fica salvo é o arquivo
  const url = URL.createObjectURL(arquivo);
  urls.push(url);
  return url;
}

function avisar(mensagem) {
  const aviso = $('#aviso');
  ($('dialog[open]') || document.body).append(aviso);
  aviso.textContent = mensagem;
  aviso.classList.add('visivel');
  clearTimeout(cronometro);
  cronometro = setTimeout(() => aviso.classList.remove('visivel'), 3000);
}

function mostrarErro(erro) {
  console.error(erro);
  avisar(erro && erro.name === 'QuotaExceededError'
    ? 'Sem espaço no navegador. Libere espaço no computador.'
    : 'Não foi possível concluir. Tente novamente.');
}

const rota = () => {
  const [, tela, id] = location.hash.split('/');
  return { tela: tela || 'home', id };
};
const grade = cartoes => `<div class="grade">${cartoes.join('')}</div>`;
const vazio = texto => `<p class="vazio">${texto}</p>`;

// Monta o título e os botões de cada tela
async function mostrarCabecalho() {
  const { tela, id } = rota();
  let html = '';
  if (tela === 'home') {
    html = `<h1>My collections</h1><p class="sub">Suas inspirações em um só lugar</p>
      <div class="barra">
        <input type="search" id="pesquisa" placeholder="Pesquisar pasta, título, pose ou música" aria-label="Pesquisar">
        <button class="botao" data-acao="nova-pasta">+ Nova pasta</button>
      </div>`;
  } else if (tela === 'favorites') {
    html = `<h1>Favorites</h1><p class="sub">As fotos que você mais ama</p><div class="barra"></div>`;
  } else {
    const pasta = await buscar('pastas', id);
    if (!pasta) { location.hash = '#/'; return; }
    html = `<a class="link" href="#/">← Voltar</a><h1>${limpar(pasta.nome)}</h1>
      <div class="barra">
        <label class="botao" tabindex="0">+ Adicionar fotos
          <input type="file" id="novas-fotos" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden>
        </label>
      </div>`;
  }
  $('#cabecalho').innerHTML = html;
  $('#nav-pastas').classList.toggle('ativo', tela !== 'favorites');
  $('#nav-favoritos').classList.toggle('ativo', tela === 'favorites');
}

// Desenha os cartões (o cabeçalho fica parado enquanto você pesquisa)
async function mostrarTela() {
  const versao = ++versaoTela;
  const [pastas, fotos] = await Promise.all([listar('pastas'), listar('fotos')]);
  if (versao !== versaoTela) return; // chegou um pedido mais novo
  const { tela, id } = rota();
  const antigas = urls;
  urls = [];
  pastas.sort((a, b) => a.criada - b.criada);
  fotos.sort((a, b) => a.criada - b.criada);
  let html;

  if (tela === 'favorites') {
    const favoritas = fotos.filter(f => f.favorita);
    html = favoritas.length ? grade(favoritas.map(cartaoFoto))
      : vazio('Nenhuma favorita ainda. Abra uma foto e toque em "Favoritar".');
  } else if (tela === 'folder') {
    const daPasta = fotos.filter(f => f.pastaId === id);
    html = daPasta.length ? grade(daPasta.map(cartaoFoto))
      : vazio('Esta pasta está vazia. Use "Adicionar fotos" para começar.');
  } else {
    const termo = normalizar($('#pesquisa') ? $('#pesquisa').value.trim() : '');
    const combina = (...textos) => normalizar(textos.join(' ')).includes(termo);
    const achadas = pastas.filter(p => combina(p.nome));
    html = achadas.length ? grade(achadas.map(p => cartaoPasta(p, fotos))) : '';
    if (termo) {
      const inspiracoes = fotos.filter(f => combina(f.titulo, f.descricao, f.musica));
      if (inspiracoes.length) html += `<h2>Inspirações</h2>` + grade(inspiracoes.map(cartaoFoto));
    }
    html = html || vazio(termo ? 'Nada encontrado. Tente outra palavra.' : 'Você ainda não tem pastas. Crie a primeira em "+ Nova pasta".');
  }
  $('#grade').innerHTML = html;
  antigas.forEach(url => URL.revokeObjectURL(url));
}

async function navegar() {
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  alterado = false;
  await mostrarCabecalho();
  await mostrarTela();
}

document.addEventListener('click', e => {
  const alvo = e.target.closest('[data-acao]');
  if (!alvo) return;
  const { acao, id } = alvo.dataset;
  if (acao === 'nova-pasta') abrirDialogoPasta();
  if (acao === 'editar-pasta') abrirDialogoPasta(id);
  if (acao === 'excluir-pasta') excluirPasta(id);
  if (acao === 'abrir-foto') abrirFoto(id);
});
document.addEventListener('input', e => { if (e.target.id === 'pesquisa') mostrarTela(); });
document.addEventListener('change', e => { if (e.target.id === 'novas-fotos') adicionarFotos(e.target, rota().id); });
// permite usar "Adicionar fotos" pelo teclado
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('label.botao')) e.target.click();
});

$('#form-pasta').addEventListener('submit', salvarPasta);
$('#form-foto').addEventListener('submit', salvarFoto);
$('#form-foto').addEventListener('input', () => { alterado = true; });
$('#btn-favoritar').addEventListener('click', favoritar);
$('#btn-excluir-foto').addEventListener('click', excluirFoto);
$('#dialogo-pasta [data-fechar]').addEventListener('click', () => $('#dialogo-pasta').close());
$('#dialogo-foto [data-fechar]').addEventListener('click', fecharFoto);
$('#dialogo-foto').addEventListener('cancel', e => { e.preventDefault(); fecharFoto(); }); // tecla Esc
window.addEventListener('hashchange', navegar);

abrirBanco().then(() => {
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); // pede para não apagar os dados
  navegar();
}).catch(() => {
  $('#grade').innerHTML = vazio('Não foi possível abrir o armazenamento. Use o Chrome ou o Edge, fora da janela anônima.');
});
