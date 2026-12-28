// Pastas: cartões, criação, edição e exclusão
let pastaEmEdicao = null;

function cartaoPasta(pasta, fotos) {
  const daPasta = fotos.filter(f => f.pastaId === pasta.id);
  const capa = pasta.capa || (daPasta[0] && daPasta[0].imagem); // sem capa, usa a 1ª foto
  const total = daPasta.length;
  return `
    <article class="cartao pasta">
      <a class="abrir" href="#/folder/${pasta.id}">
        <div class="moldura">${capa ? `<img src="${criarUrl(capa)}" alt="">` : 'Sem capa'}</div>
        <strong>${limpar(pasta.nome)}</strong>
        <span class="sub">${total} ${total === 1 ? 'foto' : 'fotos'}</span>
      </a>
      <div class="rodape">
        <button class="link" data-acao="editar-pasta" data-id="${pasta.id}">Editar</button>
        <button class="link" data-acao="excluir-pasta" data-id="${pasta.id}">Excluir</button>
      </div>
    </article>`;
}

async function abrirDialogoPasta(id) {
  pastaEmEdicao = id ? await buscar('pastas', id) : null;
  $('#form-pasta').reset();
  $('#titulo-dialogo-pasta').textContent = id ? 'Editar pasta' : 'Nova pasta';
  if (pastaEmEdicao) $('#form-pasta').elements.nome.value = pastaEmEdicao.nome;
  $('#dialogo-pasta').showModal();
}

async function salvarPasta(evento) {
  evento.preventDefault();
  const campos = evento.target.elements;
  const nome = campos.nome.value.trim();
  if (!nome) return avisar('Digite um nome para a pasta.');
  const pasta = pastaEmEdicao || { id: novoId(), criada: Date.now(), capa: null };
  pasta.nome = nome;
  if (campos.capa.files[0]) pasta.capa = campos.capa.files[0]; // grava o próprio arquivo
  try {
    await gravar('pastas', pasta);
    $('#dialogo-pasta').close();
    mostrarTela();
  } catch (erro) { mostrarErro(erro); }
}

async function excluirPasta(id) {
  const pasta = await buscar('pastas', id);
  if (!confirm(`Excluir a pasta "${pasta.nome}" e todas as fotos dela?`)) return;
  try {
    await apagarPasta(id);
    mostrarTela();
  } catch (erro) { mostrarErro(erro); }
}
