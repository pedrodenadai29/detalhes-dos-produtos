// ===================================================================
// CONFIGURAÇÃO SUPABASE
// ===================================================================

const SUPABASE_URL = window.ENV?.SUPABASE_URL;
const SUPABASE_KEY = window.ENV?.SUPABASE_KEY;

// ✅ Instância única global
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Alias para compatibilidade com o restante do código que usa 'supabase'
let supabase = supabaseClient;

window.addEventListener('load', () => {
    carregarDadosLocalStorage();
    inicializarSupabase();
});

/* ╔════════════════════════════════════════════════════════════╗
   ║  INICIALIZAÇÃO E AUTENTICAÇÃO                              ║
   ╚════════════════════════════════════════════════════════════╝ */
function inicializarSupabase() {
    try {
        // ✅ Reutiliza o cliente já criado, sem recriar
        supabase = supabaseClient;
        atualizarStatus('Conectado');
        syncData();
    } catch(error) {
        atualizarStatus('Erro ao conectar');
    }
}

let produtosData = [];
let chartsInstances ={};
// ===== RASTREAMENTO INDEPENDENTE DE REVISÃO POR ABA =====
// Cada aba rastreia SEPARADAMENTE quais produtos foram marcados como revisado
let countCadastrados ={}; //{ produto_id: true/false }
let countRevisao1 ={}; //{ produto_id: true/false }
let countRevisao2 ={}; //{ produto_id: true/false }
// Dados independentes para cada aba de revisão
let dadosCadastrados = [];
let dadosRevisao1 = [];
let dadosRevisao2 = [];

// ===== FUNÇÕES DO MODAL DE PDF =====
// ============================================
// FUNÇÃO 1: Detectar qual aba está ativa
// ============================================
/* ╔════════════════════════════════════════════════════════════╗
║  RENDERIZAÇÃO DE ABAS                                        ║
╚════════════════════════════════════════════════════════════╝ */
function detectarAbaAtiva(){
let abaAtiva = 'cadastrados';
const tabButtons = document.querySelectorAll('.tab-button');
tabButtons.forEach(btn => {
if(btn.classList.contains('active')){
const tabName = btn.textContent.toLowerCase();
if(tabName.includes('cadastrados')){
abaAtiva = 'cadastrados';
} else if(tabName.includes('1')){
abaAtiva = 'revisao1';
} else if(tabName.includes('2')){
abaAtiva = 'revisao2';
}
}
});
return abaAtiva;
}
// ============================================
// FUNÇÃO 2: Calcular dados para uma aba
// ============================================
function calcularDadosAba(abaAtiva){
let totalAba = 0;
let revisadosAba = 0;
if(abaAtiva === 'cadastrados'){
totalAba = dadosCadastrados.length;
revisadosAba = dadosCadastrados.filter(p => p.revisado_cadastrados).length;
} else if(abaAtiva === 'revisao1'){
totalAba = dadosRevisao1.length;
revisadosAba = dadosRevisao1.filter(p => p.revisado_revisao1).length;
} else if(abaAtiva === 'revisao2'){
totalAba = dadosRevisao2.length;
revisadosAba = dadosRevisao2.filter(p => p.revisado_revisao2).length;
}
const percentual = totalAba > 0 ? Math.round((revisadosAba / totalAba) * 100) : 0;
return { totalAba, revisadosAba, percentual };
}
// ============================================
// FUNÇÃO 3: Atualizar elementos HTML
// ============================================
/* ╔════════════════════════════════════════════════════════════╗
║  ATUALIZAÇÃO DE CARDS E DASHBOARD                            ║
╚════════════════════════════════════════════════════════════╝ */
function atualizarElementosHTML(abaAtiva, dados){
const { totalAba, revisadosAba, percentual } = dados;
// Determinar IDs baseado na aba
let elemTotal, elemRevisados, elemPercentual;
if(abaAtiva === 'cadastrados'){
elemTotal = document.getElementById('produtosCadastradosModalCard');
elemRevisados = document.getElementById('percentualCadastradosModal');
} else if(abaAtiva === 'revisao1'){
elemTotal = document.getElementById('produtosRevisao1ModalCard');
elemRevisados = document.getElementById('percentualRevisao1Modal');
} else if(abaAtiva === 'revisao2'){
elemTotal = document.getElementById('produtosRevisao2ModalCard');
elemRevisados = document.getElementById('percentualRevisao2Modal');
}
// Atualizar elementos (com verificação)
if(elemTotal) elemTotal.textContent = totalAba;
if(elemRevisados) elemRevisados.textContent = percentual + '%';
}
// ============================================
// FUNÇÃO PRINCIPAL (ORQUESTRADOR)
// ============================================
function atualizarCardsModalPdf(){
try {
// 1. Detectar aba ativa
const abaAtiva = detectarAbaAtiva();
// 2. Calcular dados
const dados = calcularDadosAba(abaAtiva);
// 3. Atualizar HTML
atualizarElementosHTML(abaAtiva, dados);
} catch(error){
console.error('Erro ao atualizar cards modal:', error);
}
}
/* ╔════════════════════════════════════════════════════════════╗
║  MODAIS DE EXIBIÇÃO                                          ║
╚════════════════════════════════════════════════════════════╝ */
function closePdfModal(){
document.getElementById('pdfModal').classList.remove('active');
}
function previousPdfPage(){
}
function nextPdfPage(){
}
function salvarDadosLocalStorage() {
    try {
        localStorage.setItem('dadosCadastrados',     JSON.stringify(dadosCadastrados));
        localStorage.setItem('dadosRevisao1',        JSON.stringify(dadosRevisao1));
        localStorage.setItem('dadosRevisao2',        JSON.stringify(dadosRevisao2));
        localStorage.setItem('countCadastrados', JSON.stringify(countCadastrados));
        localStorage.setItem('countRevisao1',    JSON.stringify(countRevisao1));
        localStorage.setItem('countRevisao2',    JSON.stringify(countRevisao2));
    } catch(e) {
        console.warn('Falha ao salvar no localStorage:', e);
    }
}

function carregarDadosLocalStorage() {
    try {
        const storedCad    = localStorage.getItem('dadosCadastrados');
        const storedRev1   = localStorage.getItem('dadosRevisao1');
        const storedRev2   = localStorage.getItem('dadosRevisao2');
        const storedRevCad = localStorage.getItem('countCadastrados');
        const storedRevR1  = localStorage.getItem('countRevisao1');
        const storedRevR2  = localStorage.getItem('countRevisao2');

        if(storedCad)    dadosCadastrados      = JSON.parse(storedCad);
        if(storedRev1)   dadosRevisao1         = JSON.parse(storedRev1);
        if(storedRev2)   dadosRevisao2         = JSON.parse(storedRev2);
        if(storedRevCad) countCadastrados  = JSON.parse(storedRevCad);
        if(storedRevR1)  countRevisao1     = JSON.parse(storedRevR1);
        if(storedRevR2)  countRevisao2     = JSON.parse(storedRevR2);
    } catch(e) {
        console.warn('Falha ao carregar do localStorage:', e);
    }
}

/* ╔════════════════════════════════════════════════════════════╗
║  SINCRONIZAÇÃO COM SUPABASE                                  ║
╚════════════════════════════════════════════════════════════╝ */
async function syncData(){
// Se já tem dados (F5), apenas recalcula contadores
if(produtosData.length> 0 && !window.forceSyncData){
atualizarCards();
atualizarDashboard();
return;
}
// Reset da flag de sincronização forçada
window.forceSyncData = false;
if(!supabase){
mostrarAlerta('Configure Supabase primeiro!', 'error');
return;
}
atualizarStatus('Sincronizando...');
// Reset dos rastreadores para recarregar do Supabase
countCadastrados ={};
countRevisao1 ={};
countRevisao2 ={};
try{
const{ data: ativos, error: erroAtivos } = await supabase
.from('produtos')
.select('*')
.order('categoria',{ ascending: true })
.order('nome',{ ascending: true });
produtosData = ativos || [];
// Inicializar rastreadores baseado em .revisado do Supabase
// Isso carrega o estado anterior
ativos.forEach(p =>{
// Todos começam com o mesmo estado de revisado
countCadastrados[p.id] = p.revisado_cadastrados || false;
countRevisao1[p.id] = p.revisado_revisao1 || false;
countRevisao2[p.id] = p.revisado_revisao2 || false;
});
// Inicializar dados das abas de revisão
if(dadosCadastrados.length === 0){
}
// Manter TODOS os dados do Supabase em cada aba
// Cada aba renderiza TUDO, mas rastreia separadamente quais foram marcados
if(dadosCadastrados.length === 0){
dadosCadastrados = JSON.parse(JSON.stringify(produtosData));
dadosRevisao1 = JSON.parse(JSON.stringify(produtosData));
dadosRevisao2 = JSON.parse(JSON.stringify(produtosData));
}
atualizarDashboard();
renderizarProdutos();
renderizarCadastrados();
popularFiltros();
atualizarGraficos();
atualizarStatus('Sincronizado ✓');
document.getElementById('statusBadge').classList.add('connected');
} catch(error){
mostrarAlerta('Erro ao sincronizar: ' + error.message, 'error');
atualizarStatus('Erro');
}
}
// FUNÇÃO PARA RE-RENDERIZAR ABAS APÓS SINCRONIZAÇÃO
/* ╔════════════════════════════════════════════════════════════╗
║  RENDERIZAÇÃO DE ABAS                                        ║
╚════════════════════════════════════════════════════════════╝ */
function rerenderizarAbaAtiva() {
const tabButtonAtivo = document.querySelector('.tab-button.active');
if (!tabButtonAtivo) return;
const tabName = tabButtonAtivo.getAttribute('onclick');
if (tabName.includes('grid')) {
renderizarProdutos();
} else if (tabName.includes('categories')) {
renderizarCadastrados();
} else if (tabName.includes('1revision')) {
renderizarRevisao1();
} else if (tabName.includes('2revision')) {
renderizarRevisao2();
} else if (tabName.includes('analytics')) {
atualizarGraficos();
}
}
// Modificar syncData para chamar re-renderização após completar
/* ╔════════════════════════════════════════════════════════════╗
║  SINCRONIZAÇÃO COM SUPABASE                                  ║
╚════════════════════════════════════════════════════════════╝ */
async function syncDataComRerender() {
await syncData();
// Re-renderizar a aba ativa APÓS sincronizar
setTimeout(() => {
rerenderizarAbaAtiva();
}, 100);
}
// ===== CONSOLIDAÇÃO: Função genérica para atualizar cards =====
/* ╔════════════════════════════════════════════════════════════╗
║  ATUALIZAÇÃO DE CARDS E DASHBOARD                            ║
╚════════════════════════════════════════════════════════════╝ */
function atualizarCardPorAba(nomeCard, percentualElement) {
const total = produtosData.length;
let revisadosCount = 0;
// Contar revisados baseado no elemento
if(nomeCard.includes('Cadastrados')) {
revisadosCount = Object.keys(countCadastrados).filter(k => countCadastrados[k]).length;
} else if(nomeCard.includes('1Revisao')) {
revisadosCount = Object.keys(countRevisao1).filter(k => countRevisao1[k]).length;
} else if(nomeCard.includes('2Revisao')) {
revisadosCount = Object.keys(countRevisao2).filter(k => countRevisao2[k]).length;
}
const percentual = total > 0 ? Math.round((revisadosCount / total) * 100) : 0;
const elementoCard = document.getElementById(nomeCard);
if(elementoCard) elementoCard.textContent = revisadosCount;
const elementoPercentual = document.getElementById(percentualElement);
if(elementoPercentual) elementoPercentual.textContent = percentual + '%';
}

function atualizarCards(){
    // Card Total de Produtos
    if(document.getElementById('totalProdutos')){
        document.getElementById('totalProdutos').textContent = produtosData.length;
    }
    // Card PRODUTOS CADASTRADOS
    if(document.getElementById('produtosCadastradosCard')){
        const totalCad = produtosData.length;
        const countCad = produtosData.filter(p => p.revisado_cadastrados).length; // ✅ renomeado
        const percentualCad = totalCad > 0 ? Math.round((countCad / totalCad) * 100) : 0;
        document.getElementById('produtosCadastradosCard').textContent = countCad;
        if(document.getElementById('percentualCadastrados')){
            document.getElementById('percentualCadastrados').textContent = percentualCad + '%';
        }
    }
    // Card PRODUTOS 1ª REVISÃO
    if(document.getElementById('produtos1RevisaoCard')){
        const total1 = produtosData.length;
        const count1 = produtosData.filter(p => p.revisado_revisao1).length; // ✅ renomeado
        const percentual1 = total1 > 0 ? Math.round((count1 / total1) * 100) : 0;
        document.getElementById('produtos1RevisaoCard').textContent = count1;
        if(document.getElementById('percentual1Revisao')){
            document.getElementById('percentual1Revisao').textContent = percentual1 + '%';
        }
    }
    // Card PRODUTOS 2ª REVISÃO
    if(document.getElementById('produtos2RevisaoCard')){
        const total2 = produtosData.length;
        const count2 = produtosData.filter(p => p.revisado_revisao2).length; // ✅ renomeado
        const percentual2 = total2 > 0 ? Math.round((count2 / total2) * 100) : 0;
        document.getElementById('produtos2RevisaoCard').textContent = count2;
        if(document.getElementById('percentual2Revisao')){
            document.getElementById('percentual2Revisao').textContent = percentual2 + '%';
        }
    }
    // Card Total Revisados (completos nas 3 abas)
    if(document.getElementById('produtosRevisadosCard')){
        const totalRevisados = produtosData.filter(p =>
            p.revisado_cadastrados === true &&
            p.revisado_revisao1 === true &&
            p.revisado_revisao2 === true
        ).length;
        const percentualTotal = produtosData.length > 0 ? Math.round((totalRevisados / produtosData.length) * 100) : 0;
        document.getElementById('produtosRevisadosCard').textContent = totalRevisados;
        if(document.getElementById('percentualTotal')){
            document.getElementById('percentualTotal').textContent = percentualTotal + '%';
        }
    }
}

function atualizarDashboard(){
atualizarCards();
const total = produtosData.length;
// CADASTRADOS
const cadastrados = Object.values(countCadastrados)
.filter(v => v === true).length;
const percentualCadastrados = total > 0 ? Math.round((cadastrados / total) * 100) : 0;
// REVISÃO 1
const revisao1 = Object.values(countRevisao1)
.filter(v => v === true).length;
const percentualRevisao1 = total > 0 ? Math.round((revisao1 / total) * 100) : 0;
// REVISÃO 2
const revisao2 = Object.values(countRevisao2)
.filter(v => v === true).length;
const percentualRevisao2 = total > 0 ? Math.round((revisao2 / total) * 100) : 0;
// ATUALIZAR HTML - NÚMEROS
const elemTotalProdutos = document.getElementById('totalProdutos');
if(elemTotalProdutos) elemTotalProdutos.textContent = total;
const elemCadastrados = document.getElementById('produtosCadastrados');
if(elemCadastrados) elemCadastrados.textContent = cadastrados;
const elemRevisao1 = document.getElementById('produtosRevisao1');
if(elemRevisao1) elemRevisao1.textContent = revisao1;
const elemRevisao2 = document.getElementById('produtosRevisao2');
if(elemRevisao2) elemRevisao2.textContent = revisao2;
// ATUALIZAR HTML - PERCENTUAIS
const elemPercentualCadastrados = document.getElementById('percentualCadastrados');
if(elemPercentualCadastrados) elemPercentualCadastrados.textContent = percentualCadastrados + '%';
const elemPercentualRevisao1 = document.getElementById('percentualRevisao1');
if(elemPercentualRevisao1) elemPercentualRevisao1.textContent = percentualRevisao1 + '%';
const elemPercentualRevisao2 = document.getElementById('percentualRevisao2');
if(elemPercentualRevisao2) elemPercentualRevisao2.textContent = percentualRevisao2 + '%';
}

/* ╔════════════════════════════════════════════════════════════╗
║  RENDERIZAÇÃO DE ABAS                                        ║
╚════════════════════════════════════════════════════════════╝ */

function renderizarProdutos(){
    const container = document.getElementById('produtosGrid');
    if(produtosData.length === 0){
        container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📭</div><div>Nenhum produto carregado</div></div>';
        return;
    }
    let html = '';
    produtosData.forEach(p => {
        const pdfBadge = p.pdf_url ? '📄' : '';
        const fotoBadge = p.foto_url ? '📷' : '';
        const statusIcon = p.revisado ? '✅' : '';
        const corCategoria = getCor(p.categoria) || '#ccc';
        const fotoUrl = p.foto_url ? `background-image: url('${p.foto_url}'); background-size: cover;` : '';
        
        // ADICIONADO ABAIXO: data-id="${p.id}"
        html += `
        <div class="produto-card" data-id="${p.id}" data-categoria="${p.categoria}" data-nome="${p.nome}" data-status="${p.revisado ? 'revisado' : 'nao-revisado'}">
            <div class="produto-header" style="border-left-color: ${corCategoria}">
                ${p.foto_url
                ? `<img class="produto-foto" style="${fotoUrl}" onclick="abrirFotoModal('${p.foto_url}')" />`
                : '<div class="produto-foto" style="cursor: default;"></div>'}
                <div class="produto-info" style="flex: 1;">
                    <h4>${p.nome}</h4>
                    <div class="produto-categoria">${p.categoria}</div>
                    <div class="produto-status">
                        ${statusIcon} ${pdfBadge} ${fotoBadge}
                    </div>
                </div>
            </div>
            <div class="produto-body">
                <div class="produto-actions">
                    <label class="file-input-label" style="background: #28a745; margin: 0;">
                        📎 Anexar Arquivo
                        <input
                            type="file"
                            accept="image/*,application/pdf"
                            onchange="anexarArquivo(${p.id}, event)"
                            style="display:none"
                        />
                    </label>
                    ${p.pdf_url
    ? `<button class="btn-small" style="background: #007bff;" onclick="verificarEAbrirPDF('${p.pdf_url}')">📖 Lista Técnica</button>
       <button class="btn-small" style="backgro und: #e74c3c;" onclick="removerPDF(${p.id})">🗑️ Remover LT</button>`
    : '<span style="font-size:12px; color:#999;">📄 Sem Lista Técnica</span>'}
                    <button class="btn-small" style="background: #dc3545;" onclick="deletarProduto(${p.id})">🗑️ Deletar Produto</button>
                    <button class="btn-small" style="background: #6610f2;" onclick="abrirNotasModal(${p.id}, '${p.nome}')">📝 Notas</button>
                </div>
            </div>
        </div>
        `;
    });
    container.innerHTML = html;
}

function renderizarCadastrados(){
    atualizarCards();
    const container = document.getElementById('categoriesContainer');
    const filtroInput = document.getElementById('filtroCadastrados');
    const termo = filtroInput ? filtroInput.value.trim().toLowerCase() : '';

    const categorias = {};
    dadosCadastrados.forEach(p => {
        if (termo && !p.nome.toLowerCase().includes(termo)) return; // aplica filtro
        if(!categorias[p.categoria]){
            categorias[p.categoria] = [];
        }
        categorias[p.categoria].push(p);
    });

    let html = '';
    Object.entries(categorias).forEach(([categoria, produtos]) => {
        const corCategoria = getCor(categoria) || '#ccc';
        html += `
        <div style="margin-bottom: 20px; border-radius: 8px; overflow: hidden; background: var(--bg-primary); box-shadow: var(--shadow);">
            <div style="background: linear-gradient(90deg, ${corCategoria}, ${corCategoria}dd); color: white; padding: 15px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; font-weight: 600;" class="categoria-header" onclick="this.nextElementSibling.classList.toggle('expanded')">
                <span>${categoria} (${produtos.length})</span>
                <span>▼</span>
            </div>
            <div class="categoria-conteudo expanded" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px; padding: 15px; background: var(--bg-secondary); overflow-y: auto;">
                ${produtos.map(p => `
                <div style="padding: 10px; background: var(--bg-primary); border-radius: 6px; display: flex; justify-content: space-between; align-items: center; ">
                    <span>${p.nome}</span>
                    <input type="checkbox" ${countCadastrados[p.id] ? 'checked' : ''} onchange="alternarRevisadoCadastrados(${p.id}, this.checked)" style="accent-color: ${corCategoria};">
                </div>
                `).join('')}
            </div>
        </div>
        `;
    });
    container.innerHTML = html || '<div class="empty-state"><div class="empty-state-icon">🔍</div><div>Nenhum produto encontrado com este filtro</div></div>';
}

function renderizarRevisao1(){
    atualizarCards();
    const container = document.getElementById('revision1Container');
    const filtroInput = document.getElementById('filtroRevisao1');
    const termo = filtroInput ? filtroInput.value.trim().toLowerCase() : '';

    const categorias = {};
    dadosRevisao1.forEach(p => {
        if (termo && !p.nome.toLowerCase().includes(termo)) return;
        if(!categorias[p.categoria]){
            categorias[p.categoria] = [];
        }
        categorias[p.categoria].push(p);
    });

    let html = '';
    Object.entries(categorias).forEach(([categoria, produtos]) => {
        const corCategoria = getCor(categoria) || '#ccc';
        html += `
        <div style="margin-bottom: 20px; border-radius: 8px; overflow: hidden; background: var(--bg-primary); box-shadow: var(--shadow);">
            <div style="background: linear-gradient(90deg, ${corCategoria}, ${corCategoria}dd); color: white; padding: 15px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; font-weight: 600;" class="categoria-header" onclick="this.nextElementSibling.classList.toggle('expanded')">
                <span>${categoria} (${produtos.length})</span>
                <span>▼</span>
            </div>
            <div class="categoria-conteudo expanded" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px; padding: 15px; background: var(--bg-secondary); overflow-y: auto;">
                ${produtos.map(p => `
                <div style="padding: 10px; background: var(--bg-primary); border-radius: 6px; display: flex; justify-content: space-between; align-items: center; ">
                    <span>${p.nome}</span>
                    <input type="checkbox" ${countRevisao1[p.id] ? 'checked' : ''} onchange="alternarRevisado1Revisao(${p.id}, this.checked)" style="accent-color: ${corCategoria};">
                </div>
                `).join('')}
            </div>
        </div>
        `;
    });
    container.innerHTML = html || '<div class="empty-state"><div class="empty-state-icon">🔍</div><div>Nenhum produto encontrado com este filtro</div></div>';
}

function renderizarRevisao2(){
    atualizarCards();
    const container = document.getElementById('revision2Container');
    const filtroInput = document.getElementById('filtroRevisao2');
    const termo = filtroInput ? filtroInput.value.trim().toLowerCase() : '';

    const categorias = {};
    dadosRevisao2.forEach(p => {
        if (termo && !p.nome.toLowerCase().includes(termo)) return;
        if(!categorias[p.categoria]){
            categorias[p.categoria] = [];
        }
        categorias[p.categoria].push(p);
    });

    let html = '';
    Object.entries(categorias).forEach(([categoria, produtos]) => {
        const corCategoria = getCor(categoria) || '#ccc';
        html += `
        <div style="margin-bottom: 20px; border-radius: 8px; overflow: hidden; background: var(--bg-primary); box-shadow: var(--shadow);">
            <div style="background: linear-gradient(90deg, ${corCategoria}, ${corCategoria}dd); color: white; padding: 15px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; font-weight: 600;" class="categoria-header" onclick="this.nextElementSibling.classList.toggle('expanded')">
                <span>${categoria} (${produtos.length})</span>
                <span>▼</span>
            </div>
            <div class="categoria-conteudo expanded" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px; padding: 15px; background: var(--bg-secondary); overflow-y: auto;">
                ${produtos.map(p => `
                <div style="padding: 10px; background: var(--bg-primary); border-radius: 6px; display: flex; justify-content: space-between; align-items: center; ">
                    <span>${p.nome}</span>
                    <input type="checkbox" ${countRevisao2[p.id] ? 'checked' : ''} onchange="alternarRevisado2Revisao(${p.id}, this.checked)" style="accent-color: ${corCategoria};">
                </div>
                `).join('')}
            </div>
        </div>
        `;
    });
    container.innerHTML = html || '<div class="empty-state"><div class="empty-state-icon">🔍</div><div>Nenhum produto encontrado com este filtro</div></div>';
}

/* ╔════════════════════════════════════════════════════════════╗
║  MARCAÇÃO DE REVISÃO                                         ║
╚════════════════════════════════════════════════════════════╝ */
async function alternarRevisadoPorAba(id, campo, revisado){
if(!supabase) return;
try{
// Mapear campo para nome da coluna no Supabase
const campoMap = {
'cadastrados': 'revisado_cadastrados',
'revisao1': 'revisado_revisao1',
'revisao2': 'revisado_revisao2'
};
const nomeCampo = campoMap[campo];
if(!nomeCampo) {
console.error('Campo inválido:', campo);
return;
}
const updates = {
[nomeCampo]: revisado,
atualizado_em: new Date().toISOString()
};
const { data, error } = await supabase
.from('produtos')
.update(updates)
.eq('id', id)
.select()
.single();
if(error) throw error;
} catch(error){
console.error('Erro ao atualizar:', error);
mostrarAlerta('Erro ao atualizar revisão: ' + error.message, 'error');
}
}
// Funções wrapper para manter compatibilidade com HTML existente
async function alternarRevisadoCadastrados(id, revisado){
    countCadastrados[id] = revisado;
    const produto = produtosData.find(p => p.id === id);
    if(produto) produto.revisado_cadastrados = revisado;
    atualizarDashboard();
    salvarDadosLocalStorage(); // ✅
    return alternarRevisadoPorAba(id, 'cadastrados', revisado);
}
// ===== WRAPPER PARA 1ª REVISÃO =====
async function alternarRevisado1Revisao(id, revisado){
    countRevisao1[id] = revisado;
    const produto = produtosData.find(p => p.id === id);
    if(produto) produto.revisado_revisao1 = revisado;
    atualizarDashboard();
    salvarDadosLocalStorage(); // ✅
    return salvarRevisaoAba(id, revisado, 'revisao1');
}
// ===== WRAPPER PARA 2ª REVISÃO =====
async function alternarRevisado2Revisao(id, revisado){
    countRevisao2[id] = revisado;
    const produto = produtosData.find(p => p.id === id);
    if(produto) produto.revisado_revisao2 = revisado;
    atualizarDashboard();
    salvarDadosLocalStorage(); // ✅
    return salvarRevisaoAba(id, revisado, 'revisao2');
}

/* ╔════════════════════════════════════════════════════════════╗
║  FILTRO E BUSCA                                              ║
╚════════════════════════════════════════════════════════════╝ */
function popularFiltros(){
const select = document.getElementById('filterCategoria');
const categorias = [...new Set(produtosData.map(p => p.categoria))].sort();
while(select.options.length> 1){
select.remove(1);
}
categorias.forEach(cat =>{
const option = document.createElement('option');
option.value = cat;
option.textContent = cat;
select.appendChild(option);
});
}
function filtrarProdutos(){
const searchTerm = document.getElementById('searchInput').value.toLowerCase();
const categoria = document.getElementById('filterCategoria').value;
const cards = document.querySelectorAll('.produto-card');
cards.forEach(card =>{
let mostrar = true;
if(searchTerm && !card.getAttribute('data-nome').toLowerCase().includes(searchTerm)){
mostrar = false;
}
if(categoria && card.getAttribute('data-categoria') !== categoria){
mostrar = false;
}
// Filtro de notas escritas
if(status === 'notas-escritas'){
const produtoId = parseInt(card.getAttribute('data-id'));
const produto = produtosData.find(p => p.id === produtoId);
if(!produto || !produto.notas || produto.notas.trim() === ''){
mostrar = false;
}
}card.classList.toggle('hidden', !mostrar);
});
}
// FUNÇÕES DE MODAL FOTO E PDF
/* ╔════════════════════════════════════════════════════════════╗
║  MODAIS DE EXIBIÇÃO                                          ║
╚════════════════════════════════════════════════════════════╝ */
function abrirFotoModal(url){
const modal = document.getElementById('modalFoto');
const img = document.getElementById('fotoModalImg');
const content = modal.querySelector('.modal-foto-content');
img.src = url;
modal.classList.add('active');
// Remover classes anteriores de animação
content.classList.remove('zoom-out');
content.classList.remove('zoom-in');
// Adicionar animação de zoom in
setTimeout(() => {
content.classList.add('zoom-in');
}, 10);
}
function closeFotoModal(){
const modal = document.getElementById('modalFoto');
const content = modal.querySelector('.modal-foto-content');
// Remover animação anterior
content.classList.remove('zoom-in');
// Adicionar animação de zoom out
content.classList.add('zoom-out');
// Remover active após a animação terminar
setTimeout(() => {
modal.classList.remove('active');
content.classList.remove('zoom-out');
}, 300);
}
function abrirPDFModal(url){
atualizarCardsModalPdf();
// Abre o PDF em nova aba/fullscreen
window.open(url, '_blank');
}
function closePDFModal(){
}

/* ╔════════════════════════════════════════════════════════════╗
║  UPLOAD DE ARQUIVOS                                          ║
╚════════════════════════════════════════════════════════════╝ */
async function anexarArquivo(id, event) {
    const file = event.target.files[0];
    if (!file) return;
    try {
        const isFoto = file.type.startsWith("image/");
        const isPDF = file.type === "application/pdf";
        if (!isFoto && !isPDF) {
            mostrarAlerta("Apenas imagens (JPG, PNG) ou PDF são permitidos!", "error");
            return;
        }
        mostrarAlerta("📤 Enviando arquivo...", "info");

        const ext = file.name.split(".").pop().toLowerCase();
        let nomeArquivo = "";
        let bucket = "";
        let coluna = "";
        let contentType = file.type;

        if (isFoto) {
            nomeArquivo = `foto-produto-${id}-${Date.now()}.${ext}`;
            bucket = "facchini-fotos";
            coluna = "foto_url";
        } else if (isPDF) {
            nomeArquivo = `pdf-produto-${id}-${Date.now()}.pdf`;
            bucket = "facchini-produtos"; // ✅ nome corrigido
            coluna = "pdf_url";
            contentType = "application/pdf";
        }

        // Upload
        const { data, error: erroUpload } = await supabase.storage
            .from(bucket)
            .upload(nomeArquivo, file, {
                contentType: contentType,
                upsert: true
            });
        if (erroUpload) throw erroUpload;

        // URL pública
        const { data: publicUrlData } = supabase.storage
            .from(bucket)
            .getPublicUrl(nomeArquivo);
        const publicUrl = publicUrlData.publicUrl;

        // Salva no banco
        await supabase
            .from("produtos")
            .update({ [coluna]: publicUrl })
            .eq("id", id);

        mostrarAlerta("✅ Arquivo anexado com sucesso!", "success");

        // ✅ Forçar re-sincronização para atualizar URL na memória
        window.forceSyncData = true;
        await syncData();

    } catch (error) {
        mostrarAlerta("❌ Erro ao anexar arquivo: " + error.message, "error");
    }
}

/* ╔════════════════════════════════════════════════════════════╗
║  GERENCIAMENTO DE PRODUTOS                                   ║
╚════════════════════════════════════════════════════════════╝ */

async function salvarNovoProduto(){
    const nome = document.getElementById('novoProdutoNome').value.trim();
    const categoria = document.getElementById('novoProdutoCategoria').value;
    const notas = document.getElementById('novoProdutoNotas').value.trim();

    if (!nome || !categoria) {
        const alertaNp = document.getElementById('modal-alerta-np');
        alertaNp.textContent = '⚠️ Preencha o Nome do Produto e a Categoria!';
        alertaNp.className = 'erro';
        // Limpa o alerta após 3 segundos
        setTimeout(() => {
            alertaNp.className = '';
            alertaNp.textContent = '';
        }, 3000);
        return;
    }

    try{
        mostrarAlerta('Criando produto...', 'info');
        const corCategoria = getCor(categoria);

        const { data, error } = await supabase
            .from('produtos')
            .insert([{ nome, categoria, cor: corCategoria, notas }])
            .select();
        if(error) throw error;

        const novoId = data[0].id;

        // ✅ Upload de FOTO com extensão e contentType corretos
        const fotoInput = document.getElementById('novoProdutoFoto');
        if(fotoInput.files.length > 0){
            const fotoFile = fotoInput.files[0];
            const ext = fotoFile.name.split('.').pop().toLowerCase();
            const nomeArquivo = `foto-produto-${novoId}-${Date.now()}.${ext}`;

            const { error: erroUpload } = await supabase.storage
                .from('facchini-fotos')
                .upload(nomeArquivo, fotoFile, { contentType: fotoFile.type });

            if(erroUpload){
                console.warn('Aviso: erro ao fazer upload da foto:', erroUpload.message);
            } else {
                const { data: publicUrlData } = supabase.storage
                    .from('facchini-fotos')
                    .getPublicUrl(nomeArquivo);
                await supabase.from('produtos')
                    .update({ foto_url: publicUrlData.publicUrl })
                    .eq('id', novoId);
            }
        }

        // ✅ Upload de PDF com contentType correto
        const pdfInput = document.getElementById('novoProdutoPDF');
        if(pdfInput.files.length > 0){
            const pdfFile = pdfInput.files[0];
            const nomeArquivo = `pdf-produto-${novoId}-${Date.now()}.pdf`;

            const { error: erroUpload } = await supabase.storage
                .from('facchini-produtos')
                .upload(nomeArquivo, pdfFile, { contentType: 'application/pdf' });

            if(erroUpload){
                console.warn('Aviso: erro ao fazer upload do PDF:', erroUpload.message);
            } else {
                const { data: publicUrlData } = supabase.storage
                    .from('facchini-produtos')
                    .getPublicUrl(nomeArquivo);
                await supabase.from('produtos')
                    .update({ pdf_url: publicUrlData.publicUrl })
                    .eq('id', novoId);
            }
        }

        mostrarAlerta('✓ Produto criado com sucesso!', 'success');

        // Limpar formulário
        document.getElementById('novoProdutoNome').value = '';
        document.getElementById('novoProdutoNotas').value = '';
        document.getElementById('novoProdutoCategoria').value = '';
        fotoInput.value = '';
        pdfInput.value = '';
        closeAdicionarModal();

        // ✅ Forçar re-sincronização sem zerar arrays manualmente
        window.forceSyncData = true;
        await syncData();

    } catch(error){
        mostrarAlerta('Erro: ' + error.message, 'error');
    }
}

/* ╔════════════════════════════════════════════════════════════╗
║  UTILITÁRIOS E UI                                            ║
╚════════════════════════════════════════════════════════════╝ */
function atualizarGraficos(){
if(!window.Chart) return;
// NÃO reinicializar arrays aqui - eles já foram inicializados em syncData
// e devem manter seus estados independentes
// Calcular dados para cada aba
const totalCadastrados = dadosCadastrados.length;
const countCadastrados = dadosCadastrados.filter(p => p.revisado_cadastrados).length;
const totalRevisao1 = dadosRevisao1.length;
const countRevisao1 = dadosRevisao1.filter(p => p.revisado_revisao1).length;
const totalRevisao2 = dadosRevisao2.length;
const countRevisao2 = dadosRevisao2.filter(p => p.revisado_revisao2).length;
Object.values(chartsInstances).forEach(chart =>{
if(chart) chart.destroy();
});
chartsInstances ={};
try{
// Gráfico: Revisados por Aba(DADOS INDEPENDENTES)
const ctxRevisados = document.getElementById('revisadosPorAbaChart');
if(ctxRevisados){
chartsInstances['revisadosPorAba'] = new Chart(ctxRevisados,{
type: 'bar',
data:{
labels: ['Cadastrados', '1ª Revisão', '2ª Revisão'],
datasets: [{
label: 'Revisados',
data: [countCadastrados, countRevisao1, countRevisao2],
backgroundColor: '#28a745',
borderColor: '#1e7e34',
borderWidth: 2
},{
label: 'Não Revisados',
data: [totalCadastrados - countCadastrados, totalRevisao1 - countRevisao1, totalRevisao2 - countRevisao2],
backgroundColor: '#dc3545',
borderColor: '#c82333',
borderWidth: 2
}]
},
options:{
responsive: true,
maintainAspectRatio: false,
plugins:{
legend:{
labels:{
color: 'var(--text-primary)'
}
}
},
scales:{
y:{
beginAtZero: true,
ticks:{
color: 'var(--text-primary)'
},
grid:{
color: 'var(--border-color)'
}
},
x:{
ticks:{
color: 'var(--text-primary)'
},
grid:{
color: 'var(--border-color)'
}
}
}
}
});
}
// Gráfico: Taxa de Conclusão
const ctxTaxaConclusao = document.getElementById('taxaConclusaoChart');
if(ctxTaxaConclusao){
const totalGeral = totalCadastrados + totalRevisao1 + totalRevisao2;
const revisadosGeral = countCadastrados + countRevisao1 + countRevisao2;
chartsInstances['taxaConclusao'] = new Chart(ctxTaxaConclusao,{
type: 'doughnut',
data:{
labels: ['Revisados', 'Não Revisados'],
datasets: [{
data: [revisadosGeral, totalGeral - revisadosGeral],
backgroundColor: ['#28a745', '#dc3545'],
borderColor: 'var(--bg-primary)',
borderWidth: 2
}]
},
options:{
responsive: true,
maintainAspectRatio: false,
plugins:{
legend:{
labels:{
color: 'var(--text-primary)'
}
},
tooltip:{
callbacks:{
label: function(context){
const label = context.label || '';
const value = context.parsed;
const total = context.dataset.data.reduce((a, b) => a + b, 0);
const percentage =((value / total) * 100).toFixed(1);
return label + ': ' + value + '(' + percentage + '%)';
}
}
}
}
}
});
}
// Gráfico: Distribuição por Aba(DADOS INDEPENDENTES)
const ctxDistribuicao = document.getElementById('distribuicaoAbasChart');
if(ctxDistribuicao){
chartsInstances['distribuicaoAbas'] = new Chart(ctxDistribuicao,{
type: 'pie',
data:{
labels: ['Cadastrados', '1ª Revisão', '2ª Revisão'],
datasets: [{
data: [countCadastrados, countRevisao1, countRevisao2],
backgroundColor: ['#007bff', '#ffc107', '#17a2b8'],
borderColor: 'var(--bg-primary)',
borderWidth: 2
}]
},
options:{
responsive: true,
maintainAspectRatio: false,
plugins:{
legend:{
labels:{
color: 'var(--text-primary)'
}
},
tooltip:{
callbacks:{
label: function(context){
const label = context.label || '';
const value = context.parsed;
const total = context.dataset.data.reduce((a, b) => a + b, 0);
const percentage =((value / total) * 100).toFixed(1);
return label + ': ' + value + '(' + percentage + '%)'
}
}
}
}
}
});
}
// Gráfico: Categorias
const ctxCategorias = document.getElementById('categoriasComparativeChart');
if(ctxCategorias){
const categorias ={};
dadosCadastrados.forEach(p =>{
if(!categorias[p.categoria]){
categorias[p.categoria] = 0;
}
categorias[p.categoria]++;
});
chartsInstances['categoriasComparative'] = new Chart(ctxCategorias,{
type: 'bar',
data:{
labels: Object.keys(categorias),
datasets: [{
label: 'Produtos por Categoria',
data: Object.values(categorias),
backgroundColor: '#6f42c1',
borderColor: '#5a32a3',
borderWidth: 2
}]
},
options:{
indexAxis: 'y',
responsive: true,
maintainAspectRatio: false,
plugins:{
legend:{
labels:{
color: 'var(--text-primary)'
}
}
},
scales:{
x:{
beginAtZero: true,
ticks:{
color: 'var(--text-primary)'
},
grid:{
color: 'var(--border-color)'
}
},
y:{
ticks:{
color: 'var(--text-primary)'
},
grid:{
color: 'var(--border-color)'
}
}
}
}
});
}
// Atualizar Cards de Resumo
const totalGeral = totalCadastrados + totalRevisao1 + totalRevisao2;
const revisadosGeral = countCadastrados + countRevisao1 + countRevisao2;
// Usar os dados reais de cada aba(mesma lógica do gráfico Distribuição)
document.getElementById('totalCadastradosAnalytics').textContent = countCadastrados;
document.getElementById('total1RevisaoAnalytics').textContent = countRevisao1;
document.getElementById('total2RevisaoAnalytics').textContent = countRevisao2;
document.getElementById('totalRevisadosAnalytics').textContent = revisadosGeral;
// Calcular e atualizar taxas
const taxaCadastrados = totalCadastrados> 0 ?((countCadastrados / totalCadastrados) * 100).toFixed(1) : 0;
const taxa1Revisao = totalRevisao1> 0 ?((countRevisao1 / totalRevisao1) * 100).toFixed(1) : 0;
const taxa2Revisao = totalRevisao2> 0 ?((countRevisao2 / totalRevisao2) * 100).toFixed(1) : 0;
const taxaGeral = totalGeral> 0 ?((revisadosGeral / totalGeral) * 100).toFixed(1) : 0;
document.getElementById('taxaCadastradosAnalytics').textContent = taxaCadastrados + '%';
document.getElementById('taxa1RevisaoAnalytics').textContent = taxa1Revisao + '%';
document.getElementById('taxa2RevisaoAnalytics').textContent = taxa2Revisao + '%';
document.getElementById('taxaGeralAnalytics').textContent = taxaGeral + '%';
} catch(erro){
}
}
function switchTab(event, tabName){
document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
event.target.classList.add('active');
document.getElementById(tabName).classList.add('active');
if(tabName === 'categories'){
renderizarCadastrados();
} else if(tabName === '1revision'){
renderizarRevisao1();
} else if(tabName === '2revision'){
renderizarRevisao2();
} else if(tabName === 'analytics'){
setTimeout(() => atualizarGraficos(), 100);
}
}
function toggleTheme(){
const html = document.documentElement;
const isDark = html.getAttribute('data-theme') === 'dark';
html.setAttribute('data-theme', isDark ? 'light' : 'dark');
}
function openAdicionarModal() {
const modal = document.getElementById('modalAdicionar');
if(modal) {
modal.style.display = 'flex';
modal.classList.remove('modal-zoom-out');
modal.classList.add('modal-zoom-in');
// Auto-focus
setTimeout(() => {
const input = document.getElementById('novoProdutoNome');
if(input) input.focus();
}, 100);
}
}

function closeAdicionarModal() {
    document.getElementById('modalAdicionar').style.display = 'none';
    // Limpar alerta interno
    const alertaNp = document.getElementById('modal-alerta-np');
    if (alertaNp) { alertaNp.className = ''; alertaNp.textContent = ''; }
}

function atualizarStatus(texto){
document.getElementById('statusText').textContent = texto;
}
function mostrarAlerta(mensagem, tipo = 'info'){
const container = document.getElementById('alertsContainer');
const alerta = document.createElement('div');
alerta.className = `alert alert-${tipo}`;
alerta.textContent = mensagem;
container.appendChild(alerta);
setTimeout(() => alerta.remove(), 4000);
}
function getCor(categoria){
const cores ={
'CARROCERIA': '#FF6B6B',
'FURGÃO': '#4ECDC4',
'CAÇAMBA': '#45B7D1',
'SEMIRREBOQUE': '#FFA07A',
'REBOQUE': '#98D8C8',
'BITREM': '#F7DC6F',
'RODOTREM': '#BB8FCE',
'TRITREM': '#85C1E2',
'GUINDASTE': '#F8B88B',
'POLIGUINDASTE': '#82E0AA',
'ROLL ON ROLL OFF': '#F1948A',
'TANQUE IRRIGADOR': '#85C1E2',
'PLATAFORMA SOCORRO': '#F5B7B1',
'AGRÍCOLA': '#A3E4D7',
'PRODUTOS ESPECIAIS': '#D7BDE2'
};
return cores[categoria];
}
const temaSalvo = 'light';
if(temaSalvo === 'dark'){
document.documentElement.setAttribute('data-theme', 'dark');
}

/* ╔════════════════════════════════════════════════════════════╗
   ║  SINCRONIZAÇÃO COM SUPABASE                                ║
   ╚════════════════════════════════════════════════════════════╝ */
async function sincronizarCompleto() {
    await verificarStatusLogin();
    window.forceSyncData = true;
    await syncData(); // ✅ Direto, sem recriar cliente
}

/* ╔════════════════════════════════════════════════════════════╗
║  INICIALIZAÇÃO E AUTENTICAÇÃO                                ║
╚════════════════════════════════════════════════════════════╝ */

async function fazerLogin(event) {
    event.preventDefault();

    const email = document.getElementById('loginEmail').value.trim();
    const senha = document.getElementById('loginSenha').value;
    const erroDiv = document.getElementById('loginErro');

    if (!email || !senha) {
        erroDiv.textContent = '❌ Digite email e senha';
        erroDiv.style.display = 'block';
        return;
    }

    erroDiv.style.display = 'none';

    try {
        // 1️⃣ LOGIN VIA SUPABASE AUTH
        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email,
            password: senha
        });

        if (error) {
            erroDiv.textContent = '❌ Email ou senha incorretos';
            erroDiv.style.display = 'block';
            return;
        }

        const authUser = data.user;

        // 2️⃣ BUSCA PERFIL NA TABELA usuarios
        const { data: usuario, error: erroPerfil } = await supabaseClient
            .from('usuarios')
            .select('id, email, funcionario, perfil, ativo')
            .eq('auth_id', authUser.id)
            .single();

        if (erroPerfil || !usuario) {
            erroDiv.textContent = '❌ Usuário sem perfil configurado';
            erroDiv.style.display = 'block';
            await supabaseClient.auth.signOut();
            return;
        }

        if (!usuario.ativo) {
            erroDiv.textContent = '❌ Usuário desativado';
            erroDiv.style.display = 'block';
            await supabaseClient.auth.signOut();
            return;
        }

                // 3️⃣ SALVA SESSÃO
        sessionStorage.setItem('usuario_logado', JSON.stringify({
            id: usuario.id,
            email: usuario.email,
            funcionario: usuario.funcionario,
            perfil: usuario.perfil
        }));

        document.getElementById('loginEmail').value = '';
        document.getElementById('loginSenha').value = '';

        document.body.classList.add('autenticado'); // ✅ ADICIONAR AQUI

        await verificarStatusLogin();

        mostrarAlerta(
            `✅ Bem-vindo, ${usuario.funcionario}!`,
            'success'
        );

    } catch (error) {
        console.error(error);
        erroDiv.textContent = '❌ Erro inesperado ao tentar login';
        erroDiv.style.display = 'block';
    }
}

// Verificar status de login usando sessionStorage
async function verificarStatusLogin(){
    try{
        const usuarioLogado = sessionStorage.getItem('usuario_logado');
        if(usuarioLogado){
            // Usuário autenticado
            const usuario = JSON.parse(usuarioLogado);
            const btnLogout = document.getElementById('btnLogout');
            const loginModal = document.getElementById('loginModal');
            if(loginModal) loginModal.classList.add('hidden');
            if(btnLogout) btnLogout.style.display = 'inline-flex';
            document.body.classList.add('autenticado'); // ✅ ADICIONAR
            window.usuarioAtual = usuario;
            return true;
        } else{
            // Usuário não autenticado
            const btnLogout = document.getElementById('btnLogout');
            const loginModal = document.getElementById('loginModal');
            if(loginModal) loginModal.classList.remove('hidden');
            if(btnLogout) btnLogout.style.display = 'none';
            document.body.classList.remove('autenticado'); // ✅ ADICIONAR
            window.usuarioAtual = null;
            return false;
        }
    } catch(error){
        console.error('Erro ao verificar sessão:', error);
        return false;
    }
}

// Também chamar ao carregar
window.addEventListener('load', verificarStatusLogin);
function sincronizarCompleto(){
window.forceSyncData = true;
syncData();
}

// ===== NOVO FLUXO COM LOCALSTORAGE: CACHE → UI → SUPABASE EM BACKGROUND =====
/* ╔════════════════════════════════════════════════════════════╗
║  GERENCIAMENTO DE PRODUTOS                                   ║
╚════════════════════════════════════════════════════════════╝ */
function salvarRevisaoAba(produtoId, isChecked, aba) {
// 🎯 PASSO 1: SALVAR EM LOCALSTORAGE IMEDIATAMENTE
salvarEmCache(produtoId, isChecked, aba);
// 🎯 PASSO 2: ATUALIZAR UI IMEDIATAMENTE (sem esperar Supabase)
const produtoIndex = produtosData.findIndex(p => p.id === produtoId);
if (produtoIndex !== -1) {
if (aba === 'cadastrados') {
produtosData[produtoIndex].revisado_cadastrados = isChecked;
} else if (aba === 'revisao1') {
produtosData[produtoIndex].revisado_revisao1 = isChecked;
} else if (aba === 'revisao2') {
produtosData[produtoIndex].revisado_revisao2 = isChecked;
}
}
// 🎯 PASSO 3: ATUALIZAR CONTADOR IMEDIATAMENTE
atualizarCards();
// 🎯 PASSO 4: SINCRONIZAR COM SUPABASE EM BACKGROUND (sem bloquear UI)
sincronizarEmBackground(produtoId, isChecked, aba);
}
// ===== FUNÇÃO: SALVAR EM LOCALSTORAGE (CACHE LOCAL) =====
/* ╔════════════════════════════════════════════════════════════╗
║  ARMAZENAMENTO EM CACHE                                      ║
╚════════════════════════════════════════════════════════════╝ */
function salvarEmCache(produtoId, isChecked, aba) {
// Mapear aba para chave de localStorage
const chaveMapeo = {
'cadastrados': 'revisados_cadastrados',
'revisao1': 'revisados_revisao1',
'revisao2': 'revisados_revisao2'
};
const chaveLS = chaveMapeo[aba];
if (!chaveLS) return;
// Obter array atual do localStorage
let cache = JSON.parse(localStorage.getItem(chaveLS) || '{}');
// Atualizar o status do produto
cache[produtoId] = isChecked;
// Salvar de volta ao localStorage
localStorage.setItem(chaveLS, JSON.stringify(cache));
}
// ===== FUNÇÃO: OBTER STATUS DO CACHE =====
function obterCache(aba) {
const chaveMapeo = {
'cadastrados': 'revisados_cadastrados',
'revisao1': 'revisados_revisao1',
'revisao2': 'revisados_revisao2'
};
const chaveLS = chaveMapeo[aba];
if (!chaveLS) return {};
return JSON.parse(localStorage.getItem(chaveLS) || '{}');
}
// ===== FUNÇÃO: LIMPAR CACHE DE UMA ABA =====
function limparCacheAba(aba) {
const chaveMapeo = {
'cadastrados': 'revisados_cadastrados',
'revisao1': 'revisados_revisao1',
'revisao2': 'revisados_revisao2'
};
const chaveLS = chaveMapeo[aba];
if (chaveLS) {
localStorage.removeItem(chaveLS);
}
}
// ===== FUNÇÃO: SINCRONIZAR COM SUPABASE EM BACKGROUND =====
// Prepara dados para sincronização baseado na aba
function prepararDadosSincronizacao(isChecked, aba){
let updateData = {};
if(aba === 'cadastrados'){
updateData.revisado_cadastrados = isChecked;
} else if(aba === 'revisao1'){
updateData.revisado_revisao1 = isChecked;
} else if(aba === 'revisao2'){
updateData.revisado_revisao2 = isChecked;
}
return updateData;
}
// Envia para Supabase com tratamento de erro
/* ╔════════════════════════════════════════════════════════════╗
║  SINCRONIZAÇÃO COM SUPABASE                                  ║
╚════════════════════════════════════════════════════════════╝ */
async function enviarSupabaseComRetry(produtoId, updateData){
if(Object.keys(updateData).length === 0) return false;
const {data, error} = await supabase
.from('produtos')
.update(updateData)
.eq('id', produtoId)
.select()
.single();
if(error){
mostrarAlerta('⚠️ Erro ao sincronizar', 'warning');
return false;
}
return true;
}
// Atualizar rastreador local
/* ╔════════════════════════════════════════════════════════════╗
║  GERENCIAMENTO DE PRODUTOS                                   ║
╚════════════════════════════════════════════════════════════╝ */
function atualizarRastreadorLocal(produtoId, isChecked, aba){
if(aba === 'cadastrados'){
countCadastrados[produtoId] = isChecked;
localStorage.setItem('countCadastrados', JSON.stringify(countCadastrados));
} else if(aba === 'revisao1'){
countRevisao1[produtoId] = isChecked;
localStorage.setItem('countRevisao1', JSON.stringify(countRevisao1));
} else if(aba === 'revisao2'){
countRevisao2[produtoId] = isChecked;
localStorage.setItem('countRevisao2', JSON.stringify(countRevisao2));
}
}
// Orquestrador principal - FUNÇÃO 4
/* ╔════════════════════════════════════════════════════════════╗
║  SINCRONIZAÇÃO COM SUPABASE                                  ║
╚════════════════════════════════════════════════════════════╝ */
async function sincronizarEmBackground(produtoId, isChecked, aba){
try{
// 1. Preparar dados
const updateData = prepararDadosSincronizacao(isChecked, aba);
// 2. Enviar para Supabase
const sucesso = await enviarSupabaseComRetry(produtoId, updateData);
// 3. Atualizar rastreador local (sempre)
atualizarRastreadorLocal(produtoId, isChecked, aba);
if(sucesso){
atualizarDashboard();
}
} catch(error){
mostrarAlerta('Erro: ' + error.message, 'error');
}
}
// ===== FUNÇÃO: SINCRONIZAR TODO O CACHE PENDENTE COM SUPABASE =====
async function sincronizarCachePendente() {
const abas = ['cadastrados', 'revisao1', 'revisao2'];
const chaveMapeo = {
'cadastrados': 'revisados_cadastrados',
'revisao1': 'revisados_revisao1',
'revisao2': 'revisados_revisao2'
};
for (const aba of abas) {
const chaveLS = chaveMapeo[aba];
const cache = JSON.parse(localStorage.getItem(chaveLS) || '{}');
for (const [produtoId, isChecked] of Object.entries(cache)) {
await sincronizarEmBackground(parseInt(produtoId), isChecked, aba);
}
}
}

// Variáveis globais para notas
let produtoNotasAtual = null;
// Abrir modal de notas
/* ╔════════════════════════════════════════════════════════════╗
║  MODAIS DE EXIBIÇÃO                                          ║
╚════════════════════════════════════════════════════════════╝ */
function abrirNotasModal(id, nome){
produtoNotasAtual = id;
document.getElementById('notasProdutoNome').textContent = nome;
// Carregar notas do produto
const produto = produtosData.find(p => p.id === id);
document.getElementById('notasTexto').value = produto && produto.notas ? produto.notas : '';
document.getElementById('notasModal').classList.add('active');
}
// Fechar modal de notas
function fecharNotasModal(){
document.getElementById('notasModal').classList.remove('active');
produtoNotasAtual = null;
}
// Salvar notas
/* ╔════════════════════════════════════════════════════════════╗
║  NOTAS DE PRODUTOS                                           ║
╚════════════════════════════════════════════════════════════╝ */
async function salvarNotas(){
if(!produtoNotasAtual) return;
const notas = document.getElementById('notasTexto').value;
try{
const{ error } = await supabase
.from('produtos')
.update({ notas: notas })
.eq('id', produtoNotasAtual);
if(error) throw error;
// Atualizar no array local
const produto = produtosData.find(p => p.id === produtoNotasAtual);
if(produto) produto.notas = notas;
mostrarAlerta('Notas salvas com sucesso!', 'success');
syncData();
fecharNotasModal();
syncData();
} catch(error){
mostrarAlerta('Erro ao salvar notas: ' + error.message, 'error');
}
}
// Limpar notas
function limparNotas(){
if(confirm('Tem certeza que deseja apagar todas as notas?')){
document.getElementById('notasTexto').value = '';
}
}
// Fechar modal ao clicar fora dele
document.addEventListener('click', function(event){
const modal = document.getElementById('notasModal');
if(event.target === modal){
fecharNotasModal();
}
});
// Fechar modal com tecla ESC
// ===== EVENT DELEGATION PARA CHECKBOXES =====
document.addEventListener('change', function(e) {
if (e.target.classList.contains('checkbox-revisado')) {
const checkbox = e.target;
const produtoId = checkbox.getAttribute('data-id');
const aba = checkbox.getAttribute('data-aba');
const isChecked = checkbox.checked;
if (produtoId && aba) {
salvarRevisaoAba(produtoId, isChecked, aba);
}
}
});

// ⭐ FUNÇÃO PARA ALTERNAR REVISADO CADASTRADOS
async function alternarRevisadoCadastrados(produtoId, novoStatus) {
    try {
        const { error } = await supabase
            .from('produtos')
            .update({ revisado_cadastrados: novoStatus })
            .eq('id', produtoId);
        if(error) throw error;

        countCadastrados[produtoId] = novoStatus;
        const produto = produtosData.find(p => p.id === produtoId);
        if(produto) {
            produto.revisado_cadastrados = novoStatus;
        }

        atualizarDashboard();
        atualizarCards(); // ✅ ADICIONAR ESTA LINHA

    } catch(error) {
        mostrarAlerta('Erro ao atualizar: ' + error.message, 'error');
    }
}

// ⭐ ESC FECHA MODAIS (FOTO, NOTAS, ADICIONAR)
document.addEventListener('keydown', function(event) {
if(event.key === 'Escape' || event.key === 'Esc') {
event.preventDefault();
// 1️⃣ Fechar modal de NOTAS
const notasModal = document.getElementById('notasModal');
if(notasModal && notasModal.classList.contains('active')) {
if(typeof fecharNotasModal === 'function') {
fecharNotasModal();
return;
}
}
// 2️⃣ Fechar modal de FOTO
const fotoModal = document.getElementById('modalFoto');
if(fotoModal && (fotoModal.classList.contains('active') || fotoModal.style.display === 'flex')) {
closeFotoModal();
return;
}
// 3️⃣ Fechar modal de ADICIONAR PRODUTO
const modalAdicionar = document.getElementById('modalAdicionar');
if(modalAdicionar && modalAdicionar.style.display === 'flex') {
closeAdicionarModal();
return;
}
// 4️⃣ Fechar modal de PDF
const pdfModal = document.getElementById('pdfModal');
if(pdfModal && pdfModal.classList.contains('active')) {
if(typeof closePdfModal === 'function') {
closePdfModal();
return;
}
}
}
});
// ===== SISTEMA DE INFORMATIVO =====
function abrirInformativo() {
const modal = document.getElementById('modal-informativo');
modal.classList.add('active');
document.body.style.overflow = 'hidden'; // Previne scroll
}
function fecharInformativo() {
const modal = document.getElementById('modal-informativo');
modal.classList.remove('active');
document.body.style.overflow = 'auto'; // Restaura scroll
}

// Configurar clique no botão
document.addEventListener('DOMContentLoaded', () => {
const btnInfo = document.getElementById('btn-informativo');
const modal = document.getElementById('modal-informativo');
if (btnInfo) {
btnInfo.addEventListener('click', abrirInformativo);
}

// Fechar ao clicar fora do modal
if (modal) {
modal.addEventListener('click', (e) => {
if (e.target === modal) {
fecharInformativo();
}
});
}
// Fechar com tecla ESC
document.addEventListener('keydown', (e) => {
if (e.key === 'Escape') {
fecharInformativo();
}
});
});
// ===== FIM SISTEMA DE INFORMATIVO =====
// ===== FUNÇÕES DO MODAL DE REGRAS =====
function abrirRegras() {
const modal = document.getElementById('modal-regras');
if (modal) {
modal.classList.add('active');
document.body.style.overflow = 'hidden';
}
}
function fecharRegras() {
const modal = document.getElementById('modal-regras');
if (modal) {
modal.classList.remove('active');
document.body.style.overflow = 'auto';
}
}

// Configurar evento do botão verde
document.addEventListener('DOMContentLoaded', function() {
const btnRegras = document.getElementById('btn-regras');
const modalRegras = document.getElementById('modal-regras');
if (btnRegras) {
btnRegras.addEventListener('click', function(e) {
e.stopPropagation();
abrirRegras();
});
}

if (modalRegras) {
modalRegras.addEventListener('click', function(e) {
if (e.target === modalRegras) {
fecharRegras();
}
});
}
// Fechar com ESC
document.addEventListener('keydown', function(e) {
if (e.key === 'Escape') {
fecharRegras();
}
});
});
// ===== FIM FUNÇÕES DO MODAL DE REGRAS =====

// ======================================================
// FUNÇÃO DELETAR CORRIGIDA (GLOBAL E SEM LIXEIRA)
// ======================================================
window.deletarProduto = async function(id) {
    // 1. Confirmação de Segurança
    if (!confirm('ATENÇÃO: Tem certeza que deseja excluir este produto?\nIsso apagará o card imediatamente e removerá do banco de dados.')) {
        return;
    }

    try {
        // Localiza o card na tela antes de deletar para o efeito visual
        const cardsNaTela = document.querySelectorAll(`[data-id="${id}"]`);
        
        // Feedback visual: inicia o sumiço do card
        cardsNaTela.forEach(card => {
            card.style.transition = 'all 0.4s ease';
            card.style.opacity = '0';
            card.style.transform = 'scale(0.8)';
        });

        // 2. Deletar SOMENTE da tabela oficial 'produtos' no Supabase
        const { error } = await supabase
            .from('produtos')
            .delete()
            .eq('id', id);

        if (error) throw error;

        // 3. REMOVER O CARD DA TELA DEFINITIVAMENTE (Tempo Real)
        setTimeout(() => {
            cardsNaTela.forEach(card => card.remove());
        }, 400);

        // 4. Limpar dos dados locais (Arrays) para os contadores baterem
        if (typeof produtosData !== 'undefined') {
            produtosData = produtosData.filter(p => p.id !== id);
        }
        
        // Remove dos filtros específicos para garantir que não volte ao trocar de aba
        if (typeof dadosCadastrados !== 'undefined') dadosCadastrados = dadosCadastrados.filter(p => p.id !== id);
        if (typeof dadosRevisao1 !== 'undefined') dadosRevisao1 = dadosRevisao1.filter(p => p.id !== id);
        if (typeof dadosRevisao2 !== 'undefined') dadosRevisao2 = dadosRevisao2.filter(p => p.id !== id);

        // 5. ATUALIZAÇÃO DOS CARDS DO DASHBOARD (Tempo Real)
        // Chama as funções que você me enviou para atualizar os números no topo
        if (typeof atualizarCardCadastrados === 'function') atualizarCardCadastrados();
        if (typeof atualizarCard1Revisao === 'function') atualizarCard1Revisao();
        if (typeof atualizarCard2Revisao === 'function') atualizarCard2Revisao();
        
        // Se você tiver uma função geral de dashboard, pode chamar também:
        if (typeof atualizarDashboard === 'function') atualizarDashboard();

    } catch (error) {
        console.error('Erro ao deletar:', error);
        alert('❌ Erro ao excluir: ' + error.message);
        
        // Se deu erro no banco, volta o card ao normal na tela
        const cardsNaTela = document.querySelectorAll(`[data-id="${id}"]`);
        cardsNaTela.forEach(card => {
            card.style.opacity = '1';
            card.style.transform = 'scale(1)';
        });
    }
}

// ===================================================================
// MELHORIA #3: TRATAMENTO DE ERROS CENTRALIZADO
// ===================================================================
const ErrorHandler = {
logs: [],
maxLogs: 100,
/**
* Tratador centralizado de erros
* @param {string} operacao - Nome da operação
* @param {Error} error - Objeto de erro
*/
handle(operacao, error){
const errorInfo = {
operacao,
mensagem: error?.message || 'Erro desconhecido',
stack: error?.stack || '',
timestamp: new Date().toISOString(),
url: window.location.href
};
// Adicionar ao log
this.logs.push(errorInfo);
if(this.logs.length > this.maxLogs){
this.logs.shift();
}
// Log no console
console.error(`❌ Erro em ${operacao}:`, error);
// Emitir evento
EventBus.emit('erro:capturado', errorInfo);
// Determinar mensagem do usuário
let msgUsuario = this.getMensagemUsuario(error);
// Mostrar alerta
mostrarAlerta(msgUsuario, 'error');
return errorInfo;
},
/**
* Obter mensagem amigável ao usuário
* @param {Error} error - Erro
*/
getMensagemUsuario(error){
if(!error || !error.message){
return '❌ Ocorreu um erro inesperado. Tente novamente.';
}
const msg = error.message.toLowerCase();
// Erros de conexão
if(msg.includes('failed to fetch') || msg.includes('network')){
return '🌐 Falha de conexão com o servidor. Verifique sua internet.';
}
// Erros de autenticação
if(msg.includes('permission') || msg.includes('auth') || msg.includes('401')){
return '🔐 Você não tem permissão para executar esta ação.';
}
// Erros de validação
if(msg.includes('validation') || msg.includes('invalid')){
return '⚠️ Dados inválidos. Verifique os campos e tente novamente.';
}
// Erros de arquivo
if(msg.includes('file') || msg.includes('upload')){
return '📁 Erro ao processar arquivo. Verifique o tamanho ou formato.';
}
// Erros de banco de dados
if(msg.includes('database') || msg.includes('unique') || msg.includes('foreign')){
return '💾 Erro no banco de dados. Tente novamente mais tarde.';
}
// Erro genérico
return '❌ Erro ao processar a operação. Tente novamente.';
},
/**
* Registrar retry de operação
* @param {string} operacao - Nome da operação
* @param {number} tentativa - Número da tentativa
*/
retry(operacao, tentativa){
const msg = `↻ Tentando novamente (${tentativa}) - ${operacao}`;
EventBus.emit('retry:tentativa', { operacao, tentativa });
},
/**
* Obter todos os logs
*/
getLogs(){
return this.logs;
},
/**
* Exportar logs
*/
exportLogs(){
const json = JSON.stringify(this.logs, null, 2);
const blob = new Blob([json], { type: 'application/json' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = `error-logs-${new Date().toISOString()}.json`;
a.click();
},
/**
* Limpar logs
*/
clearLogs(){
this.logs = [];
}
};
// ===================================================================
// RETRY COM BACKOFF EXPONENCIAL
// ===================================================================
const RetryManager = {
/**
* Executar operação com retry automático
* @param {function} fn - Função a executar
* @param {number} maxTentativas - Número máximo de tentativas
* @param {number} delay - Delay inicial em ms
*/
async execute(fn, maxTentativas = 3, delay = 1000){
let ultimoErro;
for(let tentativa = 1; tentativa <= maxTentativas; tentativa++){
try{
return await fn();
}catch(error){
ultimoErro = error;
if(tentativa < maxTentativas){
// Calcular delay com backoff exponencial
const delayAtual = delay * Math.pow(2, tentativa - 1);
ErrorHandler.retry(fn.name || 'operacao', tentativa);
// Esperar antes de tentar novamente
await new Promise(resolve => setTimeout(resolve, delayAtual));
}
}
}
// Todas as tentativas falharam
throw ultimoErro;
}
};
// ===================================================================
// CAPTURADOR GLOBAL DE ERROS
// ===================================================================
// Capturar erros não tratados
window.addEventListener('error', (event) => {
ErrorHandler.handle('erro-global', event.error);
});
// Capturar rejeições de promise não tratadas
window.addEventListener('unhandledrejection', (event) => {
ErrorHandler.handle('promise-rejection', event.reason);
});
// ===================================================================
// FIM MELHORIA #3: TRATAMENTO DE ERROS
// ===================================================================
// ===================================================================
// MELHORIA #4: CACHE INTELIGENTE COM TTL E VERSIONAMENTO
// ===================================================================
const CacheManager = {
VERSION: 'v1.0.0',
TTL_MS: 5 * 60 * 1000,
initVersion(){
try{
const storedVersion = localStorage.getItem('cache_version');
if(storedVersion !== this.VERSION){
localStorage.clear();
localStorage.setItem('cache_version', this.VERSION);
EventBus.emit('cache:invalidado', { motivo: 'versao', versao: this.VERSION });
}
}catch(e){
console.warn('Não foi possível verificar versão do cache:', e);
}
},
set(key, value, ttlMs = this.TTL_MS){
try{
const item = { value, expiry: Date.now() + ttlMs, created: Date.now() };
localStorage.setItem(key, JSON.stringify(item));
EventBus.emit('cache:gravado', { key, ttlMs });
}catch(e){
console.warn('Falha ao gravar no cache', key, e);
}
},
get(key){
try{
const itemStr = localStorage.getItem(key);
if(!itemStr) return null;
const item = JSON.parse(itemStr);
if(!item || !item.expiry || item.expiry < Date.now()){
localStorage.removeItem(key);
EventBus.emit('cache:expirado', { key });
return null;
}
EventBus.emit('cache:hit', { key });
return item.value;
}catch(e){
console.warn('Falha ao ler do cache', key, e);
return null;
}
},
exists(key){ return this.get(key) !== null; },
remove(key){
try{
localStorage.removeItem(key);
EventBus.emit('cache:removido', { key });
}catch(e){
console.warn('Falha ao remover do cache', key, e);
}
},
clear(){
try{
const version = localStorage.getItem('cache_version');
localStorage.clear();
if(version) localStorage.setItem('cache_version', version);
EventBus.emit('cache:limpo', {});
}catch(e){
console.warn('Falha ao limpar cache', e);
}
},
getInfo(){
const info = { size: localStorage.length, version: localStorage.getItem('cache_version'), keys: [] };
for(let i = 0; i < localStorage.length; i++){
const key = localStorage.key(i);
if(key !== 'cache_version'){
try{
const item = JSON.parse(localStorage.getItem(key));
info.keys.push({ key, expiryTime: item.expiry ? new Date(item.expiry).toLocaleString() : 'N/A', isExpired: item.expiry < Date.now() });
}catch(e){}
}
}
return info;
},
listCache(){ console.table(this.getInfo().keys); }
};
const CACHE_KEYS = {
PRODUTOS_ATIVOS: 'cache:produtos:ativos',
PRODUTOS_DELETADOS: 'cache:produtos:deletados',
CATEGORIAS: 'cache:categorias',
USUARIO: 'cache:usuario'
};
// ===================================================================
// MELHORIA #7: UPLOAD COM PROGRESSO E CONTROLE
// ===================================================================
const UploadManager = {
// Configuração
MAX_FOTO_SIZE: 5 * 1024 * 1024,  // 5 MB
MAX_PDF_SIZE: 10 * 1024 * 1024,  // 10 MB
ALLOWED_TYPES_FOTO: ['image/jpeg', 'image/png', 'image/webp'],
ALLOWED_TYPES_PDF: ['application/pdf'],
uploads: {},
/**
* Validar arquivo antes de upload
* @param {File} file - Arquivo a validar
* @param {string} tipo - 'foto' ou 'pdf'
*/
validarArquivo(file, tipo){
if(!file){
throw new Error('Nenhum arquivo selecionado');
}
const isPhoto = tipo === 'foto';
const maxSize = isPhoto ? this.MAX_FOTO_SIZE : this.MAX_PDF_SIZE;
const allowedTypes = isPhoto ? this.ALLOWED_TYPES_FOTO : this.ALLOWED_TYPES_PDF;
// Verificar tamanho
if(file.size > maxSize){
const maxMB = (maxSize / 1024 / 1024).toFixed(0);
throw new Error(`Arquivo muito grande. Máximo: \${maxMB}MB`);
}
// Verificar tipo
if(!allowedTypes.includes(file.type)){
throw new Error(`Tipo de arquivo inválido. Tipos permitidos: \${allowedTypes.join(', ')}`);
}
return true;
},
/**
* Fazer upload de arquivo com progresso
* @param {File} file - Arquivo a fazer upload
* @param {string} tipo - 'foto' ou 'pdf'
* @param {string} uploadId - ID único do upload
*/
async upload(file, tipo, uploadId){
try{
// Validar
this.validarArquivo(file, tipo);
uploadId = uploadId || Math.random().toString(36).substr(2, 9);
return new Promise((resolve, reject) => {
const xhr = new XMLHttpRequest();
// Emitir evento de início
EventBus.emit('upload:iniciado', {
id: uploadId,
arquivo: file.name,
tamanho: file.size,
tipo
});
// Progresso do upload
xhr.upload.addEventListener('progress', (e) => {
if(e.lengthComputable){
const percentual = (e.loaded / e.total) * 100;
EventBus.emit('upload:progresso', {
id: uploadId,
arquivo: file.name,
percentual: percentual.toFixed(0),
carregado: e.loaded,
total: e.total
});
}
});
// Sucesso
xhr.addEventListener('load', () => {
if(xhr.status === 200 || xhr.status === 201){
EventBus.emit('upload:concluido', {
id: uploadId,
arquivo: file.name,
url: xhr.responseText
});
resolve(xhr.responseText);
}else{
reject(new Error(`Erro no servidor: \${xhr.status}`));
}
});
// Erro
xhr.addEventListener('error', () => {
EventBus.emit('upload:erro', {
id: uploadId,
arquivo: file.name,
erro: xhr.statusText
});
console.error(`❌ Erro no upload: \${file.name}`);
reject(new Error('Erro ao fazer upload'));
});
// Cancelamento
xhr.addEventListener('abort', () => {
EventBus.emit('upload:cancelado', {
id: uploadId,
arquivo: file.name
});
reject(new Error('Upload cancelado'));
});
// Iniciar upload
const formData = new FormData();
formData.append('file', file);
formData.append('tipo', tipo);
xhr.open('POST', '/api/upload'); // Ajustar endpoint
this.uploads[uploadId] = xhr;
xhr.send(formData);
});
}catch(error){
EventBus.emit('upload:erro', {
id: uploadId,
arquivo: file.name,
erro: error.message
});
throw error;
}
},
/**
* Cancelar upload em andamento
* @param {string} uploadId - ID do upload
*/
cancelar(uploadId){
if(this.uploads[uploadId]){
this.uploads[uploadId].abort();
delete this.uploads[uploadId];
}
},
/**
* Cancelar todos os uploads
*/
cancelarTodos(){
Object.values(this.uploads).forEach(xhr => xhr.abort());
this.uploads = {};
},
/**
* Fazer upload com retry automático
* @param {File} file - Arquivo
* @param {string} tipo - Tipo
* @param {number} maxTentativas - Tentativas
*/
async uploadComRetry(file, tipo, maxTentativas = 3){
let ultimoErro;
for(let tentativa = 1; tentativa <= maxTentativas; tentativa++){
try{
const uploadId = `\${file.name}-\${tentativa}`;
return await this.upload(file, tipo, uploadId);
}catch(error){
ultimoErro = error;
if(tentativa < maxTentativas){
EventBus.emit('upload:retry', {
arquivo: file.name,
tentativa,
maxTentativas
});
// Esperar antes de tentar novamente
await new Promise(resolve => setTimeout(resolve, 2000 * tentativa));
}
}
}
throw ultimoErro;
}
};
// ===================================================================
// CLIENTE SUPABASE PARA UPLOAD (ALTERNATIVA)
// ===================================================================
const UploadSupabase = {
/**
* Upload para Supabase Storage
* @param {File} file - Arquivo
* @param {string} bucket - Nome do bucket
* @param {string} path - Caminho no bucket
*/
async upload(file, bucket, path){
try{
EventBus.emit('upload:iniciado', {
arquivo: file.name,
bucket,
path
});
// Usar supabase storage
const { data, error } = await supabase.storage
.from(bucket)
.upload(path, file, {
cacheControl: '3600',
upsert: false
});
if(error) throw error;
// Obter URL pública
const { data: urlData } = supabase.storage
.from(bucket)
.getPublicUrl(path);
EventBus.emit('upload:concluido', {
arquivo: file.name,
url: urlData.publicUrl
});
return urlData.publicUrl;
}catch(error){
EventBus.emit('upload:erro', {
arquivo: file.name,
erro: error.message
});
throw error;
}
}
};
// ===================================================================
// FIM MELHORIA #7: UPLOAD COM PROGRESSO
// ===================================================================
// ===================================================================
// MELHORIA #6: EVENT EMITTER (EVENT BUS)
// ===================================================================
const EventBus = {
events: {},
/**
* Registrar listener para um evento
* @param {string} event - Nome do evento
* @param {function} callback - Função a executar
*/
on(event, callback){
if(!this.events[event]){
this.events[event] = [];
}
this.events[event].push(callback);
// Retornar função para remover listener
return () => this.off(event, callback);
},
/**
* Registrar listener que executa uma única vez
* @param {string} event - Nome do evento
* @param {function} callback - Função a executar
*/
once(event, callback){
const wrapper = (data) => {
callback(data);
this.off(event, wrapper);
};
this.on(event, wrapper);
},
/**
* Emitir evento
* @param {string} event - Nome do evento
* @param {*} data - Dados a passar
*/
emit(event, data){
if(this.events[event]){
this.events[event].forEach(callback => {
try{
callback(data);
}catch(error){
console.error(`❌ Erro em listener de '${event}':`, error);
}
});
}
},
/**
* Remover listener
* @param {string} event - Nome do evento
* @param {function} callback - Função a remover
*/
off(event, callback){
if(this.events[event]){
this.events[event] = this.events[event].filter(cb => cb !== callback);
}
},
/**
* Remover todos os listeners de um evento
* @param {string} event - Nome do evento
*/
offAll(event){
if(this.events[event]){
delete this.events[event];
}
},
/**
* Listar todos os eventos registrados
*/
listEvents(){
return Object.keys(this.events);
}
};
// ===================================================================
// EVENTOS SUGERIDOS
// ===================================================================
// sincronizacao:iniciada      - Quando começa a sincronizar
// sincronizacao:concluida     - Quando termina com sucesso
// sincronizacao:erro          - Quando dá erro
// dados:carregados            - Quando dados vêm do Supabase
// produto:criado              - Novo produto salvo
// produto:atualizado          - Produto editado
// produto:deletado            - Produto movido para lixeira
// ui:carregando               - Mostrar loading
// ui:pronto                   - Esconder loading
// ===================================================================
// FIM MELHORIA #6: EVENT EMITTER
// ===================================================================
// ===================================================================
// MELHORIA #5: OTIMIZAÇÃO DE DOM
// ===================================================================
// ================== FUNÇÃO 1: DEBOUNCE ==================
function debounce(func, delay){
let timeoutId;
return function(...args){
clearTimeout(timeoutId);
timeoutId = setTimeout(() => func(...args), delay);
};
}
// ================== FUNÇÃO 2: THROTTLE ==================
function throttle(func, limit){
let inThrottle;
return function(...args){
if(!inThrottle){
func(...args);
inThrottle = true;
setTimeout(() => inThrottle = false, limit);
}
};
}
// ================== FUNÇÃO 3: DOCUMENT FRAGMENT BATCH ==================
function createBatchFragment(items, createElementFn){
const fragment = document.createDocumentFragment();
items.forEach(item => {
const el = createElementFn(item);
fragment.appendChild(el);
});
return fragment;
}
// ================== FUNÇÃO 4: LAZY LOADING ==================
function initLazyLoading(){
if(!('IntersectionObserver' in window)){
console.warn('IntersectionObserver não suportado');
document.querySelectorAll('img.lazy-load').forEach(img => {
if(img.dataset.src) img.src = img.dataset.src;
img.classList.remove('lazy-load');
});
return;
}
const imageObserver = new IntersectionObserver((entries, observer) => {
entries.forEach(entry => {
if(entry.isIntersecting){
const img = entry.target;
if(img.dataset.src){
img.src = img.dataset.src;
}
img.classList.remove('lazy-load');
img.classList.add('loaded');
observer.unobserve(img);
}
});
}, {
threshold: 0.1,
rootMargin: '50px'
});
document.querySelectorAll('img.lazy-load').forEach(img => {
imageObserver.observe(img);
});
}
// ================== FUNÇÃO 5: RAF BATCHING ==================
const DOMUpdateBatcher = {
pendingUpdates: [],
rafScheduled: false,
schedule(fn){
this.pendingUpdates.push(fn);
if(!this.rafScheduled){
this.rafScheduled = true;
requestAnimationFrame(() => {
this.pendingUpdates.forEach(fn => fn());
this.pendingUpdates = [];
this.rafScheduled = false;
});
}
},
flush(){
this.pendingUpdates.forEach(fn => fn());
this.pendingUpdates = [];
this.rafScheduled = false;
}
};
// ===================================================================
// FIM MELHORIA #5
// ===================================================================
// ===================================================================
// MÓDULO 1: VALIDADOR CENTRALIZADO
// ===================================================================
const Validator = {
rules: {
productName: (name) => {
const trimmed = name.trim();
return trimmed.length > 0 && trimmed.length <= 255;
},
category: (category) => {
return category && category.length > 0;
},
fileName: (name) => {
return /^[a-zA-Z0-9._\-\s]+$/.test(name);
},
fileSize: (size, maxMB) => {
return size <= (maxMB * 1024 * 1024);
},
photoFile: (file) => {
if (!file) return true;
const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
const maxSize = 5 * 1024 * 1024;
return validTypes.includes(file.type) && file.size <= maxSize;
},
pdfFile: (file) => {
if (!file) return true;
const validType = 'application/pdf';
const maxSize = 10 * 1024 * 1024;
return file.type === validType && file.size <= maxSize;
},
notes: (notes) => {
return notes.trim().length <= 1000;
}
},
validateNewProduct: (data) => {
const errors = [];
if (!this.rules.productName(data.nome)) {
errors.push('Nome do produto é obrigatório (máx 255 caracteres)');
}
if (!this.rules.category(data.categoria)) {
errors.push('Categoria é obrigatória');
}
if (data.notas && !this.rules.notes(data.notas)) {
errors.push('Notas não podem exceder 1000 caracteres');
}
if (data.foto && !this.rules.photoFile(data.foto)) {
errors.push('Foto inválida: máx 5MB (JPG ou PNG)');
}
if (data.pdf && !this.rules.pdfFile(data.pdf)) {
errors.push('PDF inválido: máx 10MB');
}
return { valid: errors.length === 0, errors: errors };
},
validateEditProduct: (data) => {
const errors = [];
if (data.nome !== undefined && !this.rules.productName(data.nome)) {
errors.push('Nome do produto é inválido');
}
if (data.categoria !== undefined && !this.rules.category(data.categoria)) {
errors.push('Categoria é inválida');
}
if (data.notas !== undefined && !this.rules.notes(data.notas)) {
errors.push('Notas não podem exceder 1000 caracteres');
}
if (data.foto && !this.rules.photoFile(data.foto)) {
errors.push('Foto inválida: máx 5MB (JPG ou PNG)');
}
if (data.pdf && !this.rules.pdfFile(data.pdf)) {
errors.push('PDF inválido: máx 10MB');
}
return { valid: errors.length === 0, errors: errors };
}
};
// ===================================================================
// MÓDULO 2: GERENCIADOR DE ARMAZENAMENTO
// ===================================================================
const StorageManager = {
save: (key, data) => {
try {
const json = JSON.stringify(data);
localStorage.setItem(key, json);
return true;
} catch (error) {
console.error('❌ Erro ao salvar dados:', error);
return false;
}
},
retrieve: (key, defaultValue = null) => {
try {
const item = localStorage.getItem(key);
return item ? JSON.parse(item) : defaultValue;
} catch (error) {
console.error('❌ Erro ao recuperar dados:', error);
return defaultValue;
}
},
remove: (key) => {
try {
localStorage.removeItem(key);
return true;
} catch (error) {
console.error('❌ Erro ao remover dados:', error);
return false;
}
},
clear: () => {
try {
localStorage.clear();
return true;
} catch (error) {
console.error('❌ Erro ao limpar storage:', error);
return false;
}
},
exists: (key) => {
return localStorage.getItem(key) !== null;
}
};
// ===================================================================
// MÓDULO 3: GERENCIADOR DE PRODUTOS
// ===================================================================
const ProductManager = {
addProduct: (productData) => {
const validation = Validator.validateNewProduct(productData);
if (!validation.valid) {
return { success: false, errors: validation.errors };
}
return { success: true, message: 'Produto válido. Preparado para salvar.' };
},
editProduct: (id, productData) => {
const validation = Validator.validateEditProduct(productData);
if (!validation.valid) {
return { success: false, errors: validation.errors };
}
return { success: true, message: 'Produto válido. Preparado para atualizar.' };
},
deleteProduct: (id) => {
if (!id) {
return { success: false, error: 'ID do produto é obrigatório' };
}
return { success: true, message: 'Produto marcado para exclusão.' };
},
restoreProduct: (id) => {
if (!id) {
return { success: false, error: 'ID do produto é obrigatório' };
}
return { success: true, message: 'Produto restaurado.' };
}
};
// ===================================================================
// FUNÇÃO AUXILIAR: VALIDAR ARQUIVO EM TEMPO REAL
// ===================================================================
function validarArquivoUpload(file, tipo = 'foto') {
if (tipo === 'foto') {
if (!Validator.rules.photoFile(file)) {
mostrarAlerta('❌ Foto inválida: máx 5MB (JPG ou PNG)', 'error');
return false;
}
mostrarAlerta('✅ Foto válida!', 'success');
return true;
}
if (tipo === 'pdf') {
if (!Validator.rules.pdfFile(file)) {
mostrarAlerta('❌ PDF inválido: máx 10MB', 'error');
return false;
}
mostrarAlerta('✅ PDF válido!', 'success');
return true;
}
}

function previewUploadFoto(input) {
    const item = document.getElementById('uploadFotoPreview');
    const info = item.querySelector('.modal-np-upload-info small');
    if (input.files && input.files[0]) {
        item.classList.add('has-file');
        info.textContent = '✅ ' + input.files[0].name;
    } else {
        item.classList.remove('has-file');
        info.textContent = 'JPG ou PNG · Máx 5MB';
    }
}

function previewUploadPdf(input) {
    const item = document.getElementById('uploadPdfPreview');
    const info = item.querySelector('.modal-np-upload-info small');
    if (input.files && input.files[0]) {
        item.classList.add('has-file');
        info.textContent = '✅ ' + input.files[0].name;
    } else {
        item.classList.remove('has-file');
        info.textContent = 'PDF · Máx 10MB';
    }
}

let currentActiveParticles = null;
let mousePos = { x: 0, y: 0 };
let isLoginActive = false;
const particlesConfig = {
"particles": {
"number": { "value": 60, "density": { "enable": true, "value_area": 800 }},
"color": { "value": "#FFD700" },
"shape": {
"type": "circle",
"stroke": { "width": 0, "color": "#000000" },
"polygon": { "nb_sides": 5 },
"image": { "src": "img/github.svg", "width": 100, "height": 100 }
},
"opacity": {
"value": 0.5,
"random": false,
"anim": { "enable": false, "speed": 1, "opacity_min": 0.1, "sync": false }
},
"size": {
"value": 2,
"random": true,
"anim": { "enable": false, "speed": 40, "size_min": 0.1, "sync": false }
},
"line_linked": {
"enable": true,
"distance": 200,
"color": "#000000",
"opacity": 0.6,
"width": 1
},
"move": {
"enable": true,
"speed": 4,
"direction": "none",
"random": false,
"straight": false,
"out_mode": "out",
"bounce": false,
"attract": { "enable": false, "rotateX": 600, "rotateY": 1200 }
}
},
"interactivity": {
"detect_on": "window",
"events": {
"onhover": { "enable": true, "mode": "repulse" },
"onclick": { "enable": true, "mode": "push" },
"resize": true
},
"modes": {
"grab": { "distance": 400, "line_linked": { "opacity": 1 }},
"bubble": { "distance": 400, "size": 40, "duration": 2, "opacity": 8, "speed": 3 },
"repulse": { "distance": 200, "duration": 0.4 },
"push": { "particles_nb": 4 },
"remove": { "particles_nb": 2 }
}
},
"retina_detect": true
};
const particlesConfigSiteNoRepulse = JSON.parse(JSON.stringify(particlesConfig));
particlesConfigSiteNoRepulse.interactivity.events.onhover.enable = false;
particlesConfigSiteNoRepulse.interactivity.events.onclick.enable = false;
function stopAllParticles() {
try {
if (window.pJSInstances) {
for (let key in window.pJSInstances) {
if (window.pJSInstances[key]) {
window.pJSInstances[key].fn.vendors.destroyParticles();
delete window.pJSInstances[key];
}
}
}
document.getElementById('particles-js').innerHTML = '';
document.getElementById('particles-js-login').innerHTML = '';
} catch(e) {}
currentActiveParticles = null;
}
function activateParticles(id, hasInteraction = false) {
if (currentActiveParticles === id) return;
stopAllParticles();
try {
if (typeof particlesJS !== 'function') {
return;
}
const config = hasInteraction ? particlesConfig : particlesConfigSiteNoRepulse;
particlesJS(id, config);
currentActiveParticles = id;
isLoginActive = hasInteraction;
} catch(err) {
}
}
// Rastrear posição do mouse GLOBALMENTE - MAS SÓ QUANDO LOGIN ESTÁ ATIVO
document.addEventListener('mousemove', (e) => {
mousePos.x = e.clientX;
mousePos.y = e.clientY;
if (isLoginActive && window.pJSInstances && window.pJSInstances[currentActiveParticles]) {
try {
window.pJSInstances[currentActiveParticles].interactivity.mouse.pos_x = mousePos.x;
window.pJSInstances[currentActiveParticles].interactivity.mouse.pos_y = mousePos.y;
window.pJSInstances[currentActiveParticles].interactivity.status = 'mousemove';
} catch(e) {}
}
});
// Rastrear quando mouse sai da janela
document.addEventListener('mouseleave', () => {
if (isLoginActive && window.pJSInstances && window.pJSInstances[currentActiveParticles]) {
try {
window.pJSInstances[currentActiveParticles].interactivity.status = 'mouseleave';
} catch(e) {}
}
});
const loginModal = document.getElementById('loginModal');
if (loginModal) {
const observer = new MutationObserver((mutations) => {
mutations.forEach((mutation) => {
if (mutation.attributeName === 'class') {
const isHidden = loginModal.classList.contains('hidden');
if (isHidden) {
activateParticles('particles-js', false);
} else {
activateParticles('particles-js-login', true);
}
}
});
});
observer.observe(loginModal, { attributes: true });
}
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', () => activateParticles('particles-js', false));
} else {
activateParticles('particles-js', false);
}

async function verificarEAbrirPDF(url) {
    try {
        const response = await fetch(url, { 
            method: 'GET',
            headers: { 'Range': 'bytes=0-0' }
        });

        if(response.ok || response.status === 206) {
            window.open(url, '_blank');
        } else {
            // Arquivo não existe mais no Storage
            mostrarAlerta('📄 Lista Técnica não encontrada. Anexe o arquivo novamente.', 'error');
        }
    } catch(error) {
        // CORS ou falha de rede — tenta abrir mesmo assim
        // Se der 404 no navegador, o usuário vê o erro lá
        console.warn('Não foi possível verificar o arquivo:', error);
        mostrarAlerta('📄 Lista Técnica não encontrada. Anexe o arquivo novamente.', 'error');
    }
}

async function removerPDF(id) {
    if(!confirm('Remover a Lista Técnica deste produto?')) return;
    try {
        // 1️⃣ Buscar URL atual do produto
        const produto = produtosData.find(p => p.id === id);
        if(!produto || !produto.pdf_url) {
            mostrarAlerta('❌ Produto sem Lista Técnica.', 'error');
            return;
        }

        // 2️⃣ Extrair nome do arquivo da URL
        // Ex: .../facchini-produtos/pdf-produto-130-123456.pdf → pdf-produto-130-123456.pdf
        const nomeArquivo = produto.pdf_url.split('/').pop();

        // 3️⃣ Deletar do Storage
        const { error: erroStorage } = await supabase.storage
            .from('facchini-produtos')
            .remove([nomeArquivo]);

        if(erroStorage) console.warn('Aviso ao deletar do storage:', erroStorage.message);

        // 4️⃣ Limpar campo no banco
        const { error: erroBanco } = await supabase
            .from('produtos')
            .update({ pdf_url: null })
            .eq('id', id);

        if(erroBanco) throw erroBanco;

        mostrarAlerta('✅ Lista Técnica removida com sucesso!', 'success');

        // 5️⃣ Re-sincronizar para atualizar a UI
        window.forceSyncData = true;
        await syncData();

    } catch(error) {
        mostrarAlerta('❌ Erro ao remover: ' + error.message, 'error');
    }
}

// SUBSTITUA por estas três:
function abrirModalLogout() {
    document.getElementById('modalLogout').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function fecharModalLogout() {
    document.getElementById('modalLogout').classList.remove('active');
    document.body.style.overflow = '';
}

async function confirmarLogout() {
    fecharModalLogout();

    try { await supabaseClient.auth.signOut(); } catch(e) { console.warn(e); }

    // ✅ Chave correta com underscore
    sessionStorage.removeItem('usuario_logado');
    window.usuarioAtual = null;

    // Forçar UI imediatamente
    document.body.classList.remove('autenticado');
    document.getElementById('loginModal').classList.remove('hidden');
    document.getElementById('btnLogout').style.display = 'none';

    // Limpar formulário
    document.getElementById('loginEmail').value = '';
    document.getElementById('loginSenha').value = '';
    document.getElementById('loginErro').style.display = 'none';

    mostrarAlerta('Logout realizado com sucesso!', 'success');
}

// ✅ Fechar com ESC
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            const modalLogout = document.getElementById('modalLogout');
            if (modalLogout && modalLogout.classList.contains('active')) {
                fecharModalLogout();
            }
        }
});

function activateParticles(id, hasInteraction = false) {
    if (currentActiveParticles === id) return;
    stopAllParticles();
    try {
        if (typeof particlesJS !== 'function') return;
        const config = hasInteraction ? particlesConfig : particlesConfigSiteNoRepulse;
        particlesJS(id, config);
        currentActiveParticles = id;
        isLoginActive = hasInteraction;

        // ✅ Remove o splash assim que as partículas estiverem ativas
        setTimeout(() => {
            const splash = document.getElementById('splash-screen');
            if (splash) splash.classList.add('oculto');
        }, 150); // 150ms garante que o canvas já foi pintado
    } catch(err) {}
}