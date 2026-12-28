// Fotografias: cartões, envio, detalhes, favoritos e exclusão
let fotoAberta = null;
let urlFotoAberta = '';
let alterado = false;

function cartaoFoto(foto) {
  return `
    <article class="cartao">
      <button class="abrir" data-acao="abrir-foto" data-id="${foto.id}">
        <div class="moldura"><img src="${criarUrl(foto.imagem)}" alt="" loading="lazy"></div>
        <strong>${foto.favorita ? '♥ ' : ''}${limpar(foto.titulo || 'Sem título')}</strong>
        <span class="sub">${limpar(foto.musica)}</span>
      </button>
    </article>`;
}

async function adicionarFotos(input, pastaId) {
  const arquivos = [...input.files];
  if (!arquivos.length) return;
  try {
    for (const [i, arquivo] of arquivos.entries()) {
      avisar(`Salvando foto ${i + 1} de ${arquivos.length}…`);
      // cada foto é um registro separado, com seus próprios textos
      await gravar('fotos', {
        id: novoId(), pastaId, imagem: arquivo, criada: Date.now() + i,
        titulo: '', descricao: '', musica: '', observacoes: '', favorita: false
      });
    }
    avisar('Fotos salvas.');
  } catch (erro) { mostrarErro(erro); }
  input.value = '';
  mostrarTela();
}

function atualizarBotaoFavorito() {
  $('#btn-favoritar').textContent = fotoAberta.favorita ? '♥ Favorita' : '♡ Favoritar';
}

async function abrirFoto(id) {
  fotoAberta = await buscar('fotos', id);
  const campos = $('#form-foto').elements;
  for (const nome of ['titulo', 'descricao', 'musica', 'observacoes']) campos[nome].value = fotoAberta[nome];
  URL.revokeObjectURL(urlFotoAberta);
  urlFotoAberta = URL.createObjectURL(fotoAberta.imagem);
  $('#foto-grande').src = urlFotoAberta;
  alterado = false;
  atualizarBotaoFavorito();
  $('#dialogo-foto').showModal();
}

async function salvarFoto(evento) {
  evento.preventDefault();
  const campos = evento.target.elements;
  for (const nome of ['titulo', 'descricao', 'musica', 'observacoes']) fotoAberta[nome] = campos[nome].value.trim();
  try {
    await gravar('fotos', fotoAberta);
    alterado = false;
    $('#dialogo-foto').close();
    avisar('Alterações salvas.');
    mostrarTela();
  } catch (erro) { mostrarErro(erro); }
}

async function favoritar() {
  try {
    // relê do banco para mudar só o favorito
    const salva = await buscar('fotos', fotoAberta.id);
    salva.favorita = !salva.favorita;
    await gravar('fotos', salva);
    fotoAberta.favorita = salva.favorita;
    atualizarBotaoFavorito();
    mostrarTela();
  } catch (erro) { mostrarErro(erro); }
}

async function excluirFoto() {
  if (!confirm('Excluir esta inspiração?')) return;
  try {
    await apagar('fotos', fotoAberta.id);
    alterado = false;
    $('#dialogo-foto').close();
    mostrarTela();
  } catch (erro) { mostrarErro(erro); }
}

function fecharFoto() {
  if (alterado && !confirm('Fechar sem salvar as alterações?')) return;
  alterado = false;
  $('#dialogo-foto').close();
}
