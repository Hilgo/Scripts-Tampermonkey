// ==UserScript==
// @name         Sala do Futuro - Lançamento automático de avaliação na sala do futuro por tabela
// @namespace    http://tampermonkey.net/
// @version      1.6
// @description  Automação de lançamento de notas de estudantes por planilha. Cole a lista de alunos com as respectivas notas para que o script atualize a tabela das notas da sala do futuro automaticamente. VERIFIQUE OS VALORES
// @author       Lucas Palma Stabile - github.com/Hilgo
// @icon         https://saladofuturoprofessor.educacao.sp.gov.br/favicon.ico
// @require      https://gist.github.com/raw/2625891/waitForKeyElements.js
// @match        https://saladofuturoprofessor.educacao.sp.gov.br/*
// @updateURL    https://github.com/Hilgo/Scripts-Tampermonkey/raw/refs/heads/main/Sala%20do%20Futuro/lan%C3%A7ar_notas_planilha.user.js
// @downloadURL  https://github.com/Hilgo/Scripts-Tampermonkey/raw/refs/heads/main/Sala%20do%20Futuro/lan%C3%A7ar_notas_planilha.user.js
// @grant        GM_addStyle
// @run-at       document-end
// ==/UserScript==

/**
 * Remove acentos e normaliza a string para comparação
 * @param {string} str - Texto de entrada
 * @returns {string} Texto sem acentos e em minúsculas
 */
function removerAcentos(str) {
    if (typeof str !== 'string') return '';
    return str
        .normalize("NFD") // Decompõe caracteres e acentos
        .replace(/[\u0300-\u036f]/g, "") // Remove marcas diacríticas
        .toLowerCase(); // Ignora maiúsculas/minúsculas
}

/**
 * Compara duas strings ignorando acentos e case
 * @param {string} a
 * @param {string} b
 * @returns {boolean} true se forem iguais ignorando acentos
 */
function compararIgnorandoAcentos(a, b) {
    return removerAcentos(a) === removerAcentos(b);
}

/**
 * Encontra o card pelo nome do estudante e retorna o input da nota.
 * @param {string} searchText - Nome do estudante.
 * @returns {HTMLElement | null} Input da nota do estudante ou Null caso não encontre.
 */

function encontrarInputNotaEstudante(searchText) {
    const cards = document.querySelectorAll(".card_aluno_avaliacao");

    for (const card of cards) {
        const nome = card.querySelector(".nome_aluno");
        if (nome && compararIgnorandoAcentos(nome.textContent.trim(), searchText.trim())) {
            return card.querySelector("[name='n.NotaAtribuida']");
        }
    }

    return null;
}

/**
 * Percorre todas as linhas da tabela 'tabelaNotas', extrai o nome do estudante
 * da primeira coluna e chama a função encontrarInputNotaEstudante para cada nome.
 */
function AplicarNotas() {
    // 1. Obter a tabela pelo ID (usando o ID fornecido na função original)
    const table = document.getElementById("tabelaNotas");
    if (!table) {
        console.error("Tabela 'tabelaNotas' não encontrada.");
        alert("Erro no script: Tabela não encontrada!");
        return;
    }

    // 2. Obter as linhas do corpo da tabela (tbody)
    // Usamos querySelectorAll('tbody > tr') para garantir que pegamos apenas as linhas de dados,
    // ignorando o thead, se houver.
    const linhas = table.querySelectorAll('tbody > tr');

    if (linhas.length === 0) {
        console.log("Nenhum estudante encontrado na tabela.");
        return;
    }

    console.log(`Iniciando processamento para ${linhas.length} estudantes...`);

    lancarNotasComDelay(linhas);

    closeModal();
}


async function lancarNotasComDelay(linhas) {
    console.log("Iniciando o lançamento automatizado com pausas...");
    let notasAplicadas = 0;
    const alunosNaoEncontrados = [];

    for (const linha of linhas) {
        const celulaNome = linha.cells[0];
        const celulaNota = linha.cells[1];

        if (celulaNome) {
            const nomeEstudante = celulaNome.textContent.trim();
            if (nomeEstudante) {
                console.log(`Buscando input para o estudante: ${nomeEstudante}`);

                const inputNota = encontrarInputNotaEstudante(nomeEstudante);
                if (inputNota) {
                    // Converte a nota substituindo a vírgula por ponto
                    const valorNota = parseFloat(celulaNota.textContent.replace(",", "."));

                    // Preenche o campo
                    preencherCampoComEventos(inputNota, valorNota);
                    linha.style.backgroundColor = '#d4edda';
                    notasAplicadas++;
                    console.log(`Nota inserida para ${nomeEstudante}. Aguardando 2,5 segundos...`);

                    // O script pausa por 2500 milissegundos antes de ir para o próximo aluno
                    await aguardar(2500);

                } else {
                    console.warn(`Input de nota NÃO encontrado para ${nomeEstudante}`);
                    alunosNaoEncontrados.push(nomeEstudante);
                }
            }
        }
    }

    console.log("Processo de lançamento finalizado!");
    const resumo = `Lançamento concluído.\nNotas aplicadas: ${notasAplicadas}.` +
        (alunosNaoEncontrados.length
            ? `\nAlunos não encontrados: ${alunosNaoEncontrados.length}\n${alunosNaoEncontrados.join('\n')}`
            : '\nTodos os alunos foram encontrados.');
    alert(resumo);
}

// função para incluir delay a uma outra função
const aguardar = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Função auxiliar fora do loop para simular a digitação humana completa
function preencherCampoComEventos(inputElement, valor) {
    inputElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    inputElement.focus({ preventScroll: true });
    inputElement.value = valor;

    // Dispara a sequência de eventos para o site reconhecer a alteração
    inputElement.dispatchEvent(new Event('focus', { bubbles: true }));
    inputElement.dispatchEvent(new Event('input', { bubbles: true }));
    inputElement.dispatchEvent(new Event('change', { bubbles: true }));
    inputElement.dispatchEvent(new Event('blur', { bubbles: true }));

    inputElement.blur();
    inputElement.style.border = '2px solid green'; // Destaca visualmente
}

// Função para criar e adicionar o modal ao DOM
function createAndAppendModal() {
    const modal = document.createElement('div');
    modal.classList.add('meu-modal');
    modal.id = 'myModal';

    // Cria o conteúdo do modal
    const modalContent = document.createElement('div');
    modalContent.classList.add('meu-modal-content');

    // === HEADER (FIXO) ===
    const modalHeader = document.createElement('div');
    modalHeader.classList.add('meu-modal-header');

    // Adiciona o título no header
    const modalTitle = document.createElement('h2');
    modalTitle.textContent = 'Lançamento de notas por planilha';
    modalTitle.style.cssText = 'margin: 0; flex: 1;';

    // Adiciona o botão de fechar no header
    const closeBtn = document.createElement('span');
    closeBtn.classList.add('meu-modal-close');
    closeBtn.innerHTML = '&times;'; // Caractere 'x'
    closeBtn.onclick = closeModal; // Define o evento de fechar

    modalHeader.appendChild(modalTitle);
    modalHeader.appendChild(closeBtn);

    // === BODY (SCROLLÁVEL) ===
    const modalBody = document.createElement('div');
    modalBody.classList.add('meu-modal-body');

    const modalText = document.createElement('p');
    modalText.textContent = 'Importe notas ao colar de uma planilha (1ª Coluna nome do aluno, 2ª Coluna Nota)';

    //Criar área para colar e montar a planilha
    const tableContainer = document.createElement('div');
    tableContainer.id = 'tableContainer';
    //Criar área para receber cópia da planilha
    const myPasteTarget = document.createElement('div');

    myPasteTarget.id = 'myPasteTarget';
    myPasteTarget.contentEditable = 'true';
    myPasteTarget.style.cssText = 'border: 1px solid black; min-height: 50px; margin: 10px 0;';
    myPasteTarget.innerHTML = 'Cole a planilha aqui:';
    myPasteTarget.addEventListener('paste', async (event) => {
        event.preventDefault(); // Prevent default paste behavior
        const clipboardData = event.clipboardData || window.clipboardData;
        const pastedText = clipboardData.getData('text/plain');

        // processar texto colado
        createTableFromText(pastedText);

        function createTableFromText(text) {
            const rows = text.split('\n').filter(row => row.trim() !== ''); // Separar por nova linha, filtrar linhas vazias
            const tableData = rows.map(row => row.split('\t')); // Separar cada linha por tab (assumindo valor separado por tab)

            // tableData  é uma matriz, pronta para criar a tabela
            buildHtmlTable(tableData);
        }

        function buildHtmlTable(data) {
            // tabela a ser inserida
            tableContainer.innerHTML = ''; // Limpar conteúdo prévio

            const table = document.createElement('table');
            table.border = '1';
            table.id = "tabelaNotas";

            // 1. Criar o THEAD
            const thead = document.createElement('thead');
            const headerRow = document.createElement('tr');

            // Criar célula para 'Nome'
            const thNome = document.createElement('th');
            thNome.textContent = 'Nome';
            headerRow.appendChild(thNome);

            // Criar célula para 'Nota'
            const thNota = document.createElement('th');
            thNota.textContent = 'Nota';
            headerRow.appendChild(thNota);

            // Adicionar a linha de cabeçalho ao thead
            thead.appendChild(headerRow);
            // Adicionar o thead à tabela
            table.appendChild(thead);

            // 2. Criar o TBODY (Opcional, mas boa prática para organizar o corpo da tabela)
            const tbody = document.createElement('tbody');

            // 3. Iterar sobre os dados e adicionar ao TBODY
            data.forEach(rowData => {
                const tr = document.createElement('tr');
                rowData.forEach(cellData => {
                    const td = document.createElement('td');
                    td.textContent = cellData;
                    tr.appendChild(td);
                });
                tbody.appendChild(tr); // Adicionar linha ao tbody, não diretamente à tabela
            });

            // Adicionar o tbody à tabela
            table.appendChild(tbody);
            tableContainer.appendChild(table);
        }
    });

    modalBody.appendChild(modalText);
    modalBody.appendChild(myPasteTarget);
    modalBody.appendChild(tableContainer);

    // === FOOTER (FIXO) ===
    const modalFooter = document.createElement('div');
    modalFooter.classList.add('meu-modal-footer');

    //Criar botão para setar notas aos alunos
    const botaoSalvar = document.createElement("button");
    botaoSalvar.className = "btn btn-primary";
    botaoSalvar.title = "Ao clicar, os valores da tabela serão incluídos na tabela automaticamente, VALIDE OS VALORES ANTES DE SALVAR";
    botaoSalvar.textContent = "Aplicar Notas";
    botaoSalvar.style = "padding: 5px; width: 50%;";
    botaoSalvar.onclick = () => {
        AplicarNotas();
    };

    modalFooter.appendChild(botaoSalvar);

    // Monta a estrutura final
    modalContent.appendChild(modalHeader);
    modalContent.appendChild(modalBody);
    modalContent.appendChild(modalFooter);
    modal.appendChild(modalContent);

    // Adiciona o modal ao corpo do documento
    document.body.appendChild(modal);

}
// Função para abrir o modal (adiciona a classe show-modal)
function openModal() {
    const modal = document.getElementById('myModal');
    if (modal) {
        modal.classList.add('meu-modal-show');
    }
}

// Função para fechar o modal (remove a classe show-modal ou define display none)
function closeModal() {
    const modal = document.getElementById('myModal');
    if (modal) {
        modal.classList.remove('meu-modal-show');
    }
}

// Fecha o modal se o usuário clicar fora do conteúdo
window.onclick = function (event) {
    const modal = document.getElementById('myModal');
    if (event.target === modal) {
        closeModal();
    }
}

document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
        const modal = document.getElementById('myModal');
        if (modal && modal.classList.contains('meu-modal-show')) {
            closeModal();
        }
        return;
    }

    if (event.altKey && event.key.toLowerCase() === 'n') {
        const botao = document.querySelector('#botaoLancarNotasPlanilha button');
        if (botao) {
            event.preventDefault();
            botao.click();
        }
    }
});

function inicializar() {
    const botao = document.createElement("button");
    botao.className = "btn btn-secondary";
    botao.title = "Lance notas automaticamente por uma planilha (atalho: Alt + N)";
    botao.style = "padding: 5px; white-space: nowrap;";
    botao.onclick = () => {
        openModal();
    };
    botao.textContent = "Lançar notas por planilha";
    waitForKeyElements("input[title='Buscar']", function () {
        if (!location.pathname.endsWith("diario-classe__avalicao___lancamentoDetalhes")) {
            console.log("NÃO É PÁGINA LANÇAMENTO DETALHES");
            return; //Criar botão apenas no lançamento e não na consulta
        }
        if (!document.getElementById('myModal')) {
            createAndAppendModal();
        }

        if (document.getElementById('botaoLancarNotasPlanilha')) return;

        // O campo de busca fica dentro do div com margem; o botão entra ao lado dele.
        const busca = document.querySelector("input[title='Buscar']");
        if (!busca || !busca.parentElement) return;
        const containerBusca = busca.parentElement;
        const containerBotao = document.createElement('div');
        containerBotao.id = 'botaoLancarNotasPlanilha';
        containerBotao.style.cssText = 'margin-left: 10px; display: flex; align-items: baseline;';
        containerBotao.appendChild(botao);
        containerBusca.after(containerBotao);

        //incluir atalho para salvar notas 
        const btnSalvar = [...document.querySelectorAll("button")]
            .find(btn =>
                btn.textContent.trim().includes("Salvar Notas")
            );

        if (btnSalvar) {

            btnSalvar.title = "Salvar Notas (Alt + S)";

            document.addEventListener("keydown", e => {

                if (e.altKey && e.key.toLowerCase() === "s") {
                    e.preventDefault();                    
                    btnSalvar.scrollIntoView({
                        behavior: "smooth",
                        block: "center"
                    });
                    btnSalvar.click();
                }
            });
        }
    });
}

(function () {
    'use strict';

    GM_addStyle(`
        .meu-modal {
    display: none;
    position: fixed;
    z-index: 1;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.7);
    justify-content: center;
    align-items: center;
}

.meu-modal-content {
    background-color: #fefefe;
    border: 1px solid #888;
    border-radius: 5px;
    box-shadow: 0 4px 8px rgba(0,0,0,0.2);
    width: 50%;
    max-height: 580px;
    display: flex;
    flex-direction: column;
}

.meu-modal-header {
    padding: 20px 20px 0 20px;
    flex-shrink: 0;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
}

.meu-modal-body {
    padding: 0 20px;
    overflow-y: auto;
    flex: 1;
}

.meu-modal-footer {
    padding: 15px 20px;
    border-top: 1px solid #ddd;
    flex-shrink: 0;
    display: flex;
    justify-content: center;
}

.meu-modal-close {
    color: #aaa;
    font-size: 28px;
    font-weight: bold;
    cursor: pointer;
    margin: 0;
    padding: 0;
}

.meu-modal-close:hover,
.meu-modal-close:focus {
    color: #000;
    text-decoration: none;
    cursor: pointer;
}

.meu-modal-show {
   display: flex;
}
#tabelaNotas{
   margin: 5px auto;
}
#tabelaNotas td,#tabelaNotas th{
   border: 1px solid black;
   padding: 2px;
   text-align: left;
}
    `);

    waitForKeyElements(".card_aluno_avaliacao", inicializar);

})();
