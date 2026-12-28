// Tudo que conversa com o IndexedDB (o banco de dados do navegador)
let db;

function abrirBanco() {
  return new Promise((resolve, reject) => {
    const pedido = indexedDB.open('posed', 1);
    pedido.onupgradeneeded = () => {
      pedido.result.createObjectStore('pastas', { keyPath: 'id' });
      pedido.result.createObjectStore('fotos', { keyPath: 'id' });
    };
    pedido.onsuccess = () => { db = pedido.result; resolve(); };
    pedido.onerror = () => reject(pedido.error);
  });
}

// Executa uma operação e só confirma quando os dados foram mesmo gravados
function transacao(lojas, modo, acao) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(lojas, modo);
    const pedido = acao(tx);
    tx.oncomplete = () => resolve(pedido && pedido.result);
    tx.onabort = () => reject(tx.error);
  });
}

const listar = loja => transacao(loja, 'readonly', tx => tx.objectStore(loja).getAll());
const buscar = (loja, id) => transacao(loja, 'readonly', tx => tx.objectStore(loja).get(id));
const gravar = (loja, item) => transacao(loja, 'readwrite', tx => tx.objectStore(loja).put(item));
const apagar = (loja, id) => transacao(loja, 'readwrite', tx => tx.objectStore(loja).delete(id));

// Apaga a pasta e todas as fotos dela de uma só vez
function apagarPasta(id) {
  return transacao(['pastas', 'fotos'], 'readwrite', tx => {
    tx.objectStore('pastas').delete(id);
    const fotos = tx.objectStore('fotos');
    fotos.getAll().onsuccess = e =>
      e.target.result.filter(f => f.pastaId === id).forEach(f => fotos.delete(f.id));
  });
}

const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
