# Pendências — LNStudio

Lista organizada a partir da análise do projeto em 28/12/2026.
Os itens concluídos estão marcados com [x]. A classificação indica o tipo de trabalho; o nível 1 tem correção prioritária.

## 1 — Erros: correção prioritária

- [x] **Reprocessamento de capítulos:** impedir que o mesmo capítulo seja duplicado no contexto ativo e incremente indevidamente a numeração do próximo.
- [x] **Validação insuficiente do JSON:** validar a estrutura e os tipos dos dados recebidos antes de alterar a obra, evitando alterações parciais e falhas com respostas incompletas.
- [x] **JSON exibido diferente do copiado:** garantir que a visualização represente exatamente o conteúdo copiado para envio à IA.
- [x] **Markdown sem sanitização:** sanitizar o HTML gerado a partir do Markdown antes de inseri-lo na página.
- [x] **Importação sem validação do formato:** validar os marcadores esperados antes de substituir a história atual e evitar mensagem de sucesso para arquivos incompatíveis.

Validação concluída em 28/12/2026: 28 testes de regressão aprovados, incluindo sanitização real com DOMPurify, rejeição de JSON inválido sem alterações parciais e exportação/reimportação de Markdown. A substituição de capítulos já consolidados é rejeitada para preservar a coerência do resumo e da bíblia.

## 2 — Sugestões de melhorias nas rotinas existentes

- [x] **Organização do código:** interface em `index.html`, estilos em `css/styles.css` e lógica em `js/app.js`, incluindo a remoção dos estilos inline. Suíte de 28 testes aprovada após a separação.
- [x] **Documentação:** `README.md` com execução local e publicação estática, fluxo de uso, estrutura dos arquivos e dos dados, formatos de resposta/Markdown, armazenamento local, dependências e testes.
- [x] **Testes:** adicionar testes para processamento das respostas e exportação/reimportação. Concluído junto às correções do nível 1, com a suíte de regressão `tests/level1.test.cjs`. No nível 2, execução padronizada com `npm ci` / `npm test` e ampliação com `tests/level2.test.cjs`, incluindo integração real de Alpine e bibliotecas em DOM simulado.
- [x] **Dependências:** versões completas fixadas nas URLs do CDN e em `package.json`, com `package-lock.json` para instalação reproduzível. Teste automático confere versões e caminhos dos arquivos.
- [x] **Mensagens de erro:** informar caminhos de campos (inclusive índices de listas), tipos esperados e marcadores ausentes, duplicados ou fora de ordem. Erros permanecem visíveis até serem fechados; falhas de cópia orientam sobre permissões e HTTPS/localhost.

Validação do nível 2 concluída em 28/12/2026: instalação reproduzida com `npm ci`, 35 testes aprovados sem falhas ou testes ignorados, sintaxe de `js/app.js` verificada e as seis URLs versionadas do CDN confirmadas com HTTP 200. A integração da página foi verificada em DOM simulado com as bibliotecas reais; não foi feita inspeção visual em navegador.

## 3 — Sugestões de novas rotinas

- [ ] **Salvamento automático:** salvar o progresso automaticamente.
- [ ] **Aviso de alterações não salvas:** avisar ao sair ou fechar a página com alterações pendentes de salvamento.
- [ ] **Importação de Markdown comum:** permitir importar arquivos sem depender dos marcadores internos do LNStudio.

Os itens do nível 3 são propostas de expansão; sua ausência não representa um erro nas rotinas atuais.

## Novas funcionalidades solicitadas

- [x] **Seletor de gêneros:** ícone ao lado do campo, catálogo de 30 opções com seleção múltipla e sorteio de três gêneros sem repetição.
- [x] **Seletor de elementos obrigatórios:** ícone ao lado do campo, catálogo de 60 opções com seleção múltipla e sorteio de seis elementos sem repetição.
- [x] **Aplicação e cancelamento:** seleção inicial baseada no campo atual; sorteio ajustável antes de aplicar; cancelamento preserva o estado; entradas personalizadas são mantidas ao aplicar.

Validação em 28/12/2026: 41 testes aprovados, incluindo abertura e fechamento do modal Bootstrap, listas e checkboxes com Alpine, sorteio e aplicação dos valores nos campos em DOM simulado com as bibliotecas reais.
