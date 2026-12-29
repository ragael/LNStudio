# LNStudio — Light Novel Studio

Aplicação web para organizar a escrita de light novels com uma IA externa. O LNStudio mantém as configurações da obra, os capítulos completos, os ganchos narrativos e o contexto canônico usado na próxima solicitação à IA.

A interação com a IA é manual: o usuário copia o JSON produzido pelo aplicativo, envia para a IA e cola a resposta JSON no LNStudio. Não há backend, conta de usuário ou chamada direta a uma API de IA.

## Executar

Na pasta do projeto, inicie um servidor estático. Com Python instalado:

```powershell
python -m http.server 8080 --bind 127.0.0.1
```

Abra [http://localhost:8080](http://localhost:8080). Use sempre o mesmo endereço e a mesma porta para acessar as obras salvas naquele navegador. HTTPS ou localhost também permitem o uso da área de transferência, sujeito à permissão do navegador.

Não há compilação. Para usar o aplicativo, não é necessário instalar os pacotes npm: as bibliotecas da interface são carregadas por CDN. A conexão com a internet é necessária para esses recursos; o tema também referencia fontes do Google Fonts.

Para publicar em uma hospedagem estática, envie `index.html` e as pastas `css/` e `js/`, preservando os caminhos relativos. As pastas `node_modules/` e `tests/` não são necessárias na hospedagem.

## Fluxo de uso

1. Informe o título, os gêneros e os elementos obrigatórios. A capa é opcional. Se o título ficar vazio, as instruções pedem à IA que crie um.
2. Confira o próximo número de capítulo e o limite para consolidação, cujo padrão é cinco capítulos.
3. Use **Copiar JSON p/ IA** e envie o conteúdo para a IA de sua preferência. **Ver JSON** exibe o mesmo conteúdo que será copiado.
4. Cole a resposta completa em **Processar IA** e clique em **Processar Resposta**. A resposta deve conter somente JSON, sem cercas de código Markdown.
5. Leia os capítulos pelo estado canônico. Salve o progresso na memória local ou exporte o livro `.md` pelo menu **Salvar**.

O **modo completo** é o padrão para obras novas e antigas sem preferência salva. A seleção em **Modo de geração** fica em `controle.modo` na memória e em `modo` nos metadados do Markdown ao salvar a obra.

No **modo compacto**, a primeira geração sem capítulos ativos cria apenas o novo capítulo. Nas seguintes, a IA revisa o último capítulo e gera o próximo na mesma resposta. Além dos campos de geração, são obrigatórios `relatorio_revisao` e `atualizacao_canonico` com `ate_capitulo` (número do último ativo), `novo_resumo_acumulado` e `nova_biblia_da_obra`. O resumo e a bíblia cobrem todos os ativos anteriores, inclusive na primeira troca de modo. Apenas o capítulo novo permanece ativo.

Ao voltar ao completo, o ciclo continua com os ativos atuais e o limite anterior. Uma resposta combinada ainda pode ser processada após essa troca. Se já copiou uma solicitação completa e mudou para compacto, copie o JSON novamente antes de gerar para incluir a consolidação.

No modo completo, quando o limite de capítulos ativos é atingido, as instruções enviadas pedem uma consolidação: a IA atualiza o resumo acumulado e a bíblia da obra em vez de gerar outro capítulo. A decisão é executada pela IA; o aplicativo valida e aplica a ação retornada.

Os capítulos completos continuam no arquivo da obra. Somente o ciclo ativo é enviado junto ao resumo e à bíblia, reduzindo o volume de contexto. A capa e o identificador interno também ficam fora do JSON enviado à IA.

### Sugestões de gêneros e elementos

O ícone de lista ao lado de **Gêneros** abre uma seleção com 30 opções. Ao lado de **Elementos Obrigatórios**, o mesmo ícone abre 60 sugestões de recursos narrativos. Os campos continuam aceitando texto livre, com uma entrada por linha.

- Marque quantas opções desejar; os botões sorteiam três gêneros ou seis elementos, sem repetição.
- Cada sorteio troca somente as opções marcadas no modal. Você pode marcar ou desmarcar itens depois do sorteio.
- **Aplicar seleção** atualiza as opções do catálogo no campo e mantém as entradas personalizadas. Opções do catálogo desmarcadas são removidas.
- **Cancelar**, fechar pelo X ou sair do modal descarta as mudanças. Ao reabrir, a seleção reflete novamente o campo atual.
- Os rascunhos do modal não são salvos nem enviados à IA. As opções aplicadas seguem o fluxo normal de salvamento, exportação e cópia do JSON.

## Organização do código

| Arquivo | Responsabilidade |
| --- | --- |
| `index.html` | Estrutura da interface e vínculos declarativos do Alpine.js |
| `css/styles.css` | Estilos, componentes e adaptação para celular |
| `js/app.js` | Estado inicial, instruções da IA, validação, processamento, leitura, armazenamento e importação/exportação |
| `tests/level1.test.cjs` | Regressões dos fluxos de capítulos, JSON, Markdown e sanitização |
| `tests/level2.test.cjs` | Organização dos arquivos, versões, mensagens de erro e integração da página |
| `tests/suggestions.test.cjs` | Catálogos, sorteio sem repetição e aplicação das seleções com preservação do texto livre |
| `package.json` | Versões exatas das dependências e comando de testes |
| `package-lock.json` | Resolução reproduzível das dependências de desenvolvimento e testes |
| `PENDENCIAS.md` | Acompanhamento dos erros, melhorias e propostas de novas rotinas |

Os scripts usam `defer` e executam na ordem do HTML. A fábrica `lightNovelApp()` deve estar disponível antes de o Alpine inicializar a interface. Os validadores e o estado inicial ficam no mesmo arquivo JavaScript, sem exigir um empacotador.

## Estrutura dos dados

| Campo | Conteúdo |
| --- | --- |
| `id` | Identificador interno da obra, usado na chave de salvamento |
| `_instrucoes_de_execucao` | Regras narrativas, algoritmo de decisão e formatos de resposta para a IA |
| `obra` | `titulo`, `capa` em Data URL, `generos` e `elementos_obrigatorios` |
| `controle` | `modo`, `proximo_capitulo_numero` e `limite_capitulos_para_resumo` |
| `canonico.biblia_da_obra` | `regras_do_mundo`, `personagens` e `fatos_estabelecidos` |
| `canonico.resumo_acumulado` | Resumo dos capítulos já consolidados |
| `canonico.ganchos_pendentes` | Lista de mistérios e linhas narrativas ainda abertos |
| `canonico.capitulos` | Capítulos ativos que ainda participam do contexto da IA |
| `capitulos_arquivados` | Todos os capítulos completos, inclusive os ativos |

O campo `$schema` presente no estado não representa um esquema de validação completo da aplicação. A validação das respostas é implementada nas funções de `js/app.js`.

### Resposta de capítulo

```json
{
  "acao_executada": "NOVO_CAPITULO_GERADO",
  "obra_info": { "titulo": "Título da obra" },
  "relatorio_revisao": {
    "capitulo_anterior_aprovado": true,
    "observacoes": "Sem inconsistências identificadas."
  },
  "capitulo": {
    "numero": 1,
    "titulo": "O início",
    "conteudo_markdown": "Corpo narrativo do capítulo em Markdown."
  },
  "ganchos_pendentes": ["Quem deixou a mensagem?"]
}
```

`REVISAO_E_CORRECAO_GERADA` usa o mesmo formato e pode representar um próximo capítulo de correção narrativa. `obra_info` e `relatorio_revisao` são opcionais; se enviados, seus campos são validados. O capítulo e a lista de ganchos são obrigatórios. A lista pode estar vazia.

O número deve ser o próximo configurado ou o de um capítulo ativo já existente. Reenviar um capítulo ativo substitui suas cópias sem duplicá-lo nem avançar a numeração novamente. A substituição de um capítulo já consolidado é rejeitada para manter o resumo e a bíblia coerentes.

As instruções pedem capítulos de 3.000 a 5.000 palavras, mas a aplicação não faz contagem de palavras nem valida o conteúdo narrativo.

### Resposta de consolidação

```json
{
  "acao_executada": "RESUMO_E_BIBLIA_ATUALIZADOS",
  "atualizacao_canonico": {
    "nova_biblia_da_obra": {
      "regras_do_mundo": "Regras atualizadas.",
      "personagens": [{ "nome": "Lia", "descricao": "Exploradora" }],
      "fatos_estabelecidos": ["O portal foi fechado."]
    },
    "novo_resumo_acumulado": "Resumo global atualizado.",
    "novos_capitulos": []
  },
  "ganchos_pendentes": []
}
```

Todos os campos desse exemplo são obrigatórios. `novos_capitulos` deve ser uma lista vazia, enquanto os capítulos completos permanecem no arquivo. Respostas inválidas são rejeitadas antes de alterar o estado; o texto colado permanece disponível para correção.

### Memória local e livro Markdown

O IndexedDB armazena cada obra na chave `ln_save_<id>`, com os campos `title`, `timestamp` e `data` (estado completo serializado em JSON). O carregamento mantém compatibilidade com a antiga chave única `light_novel_studio_save`.

O salvamento é manual e pertence ao navegador e à origem usada para abrir o aplicativo. Outro navegador, perfil, computador, endereço ou porta pode apresentar uma memória diferente. Exporte o `.md` para transportar a obra ou manter uma cópia fora do navegador.

O `.md` exportado combina texto legível com comentários de controle:

- `METADATA` contém o ID e os números de controle.
- Blocos `START_TITULO`/`END_TITULO`, `GENEROS`, `ELEMENTOS`, `CAPITULOS`, `RESUMO`, `REGRAS`, `PERSONAGENS`, `FATOS` e `GANCHOS` delimitam as seções obrigatórias, nessa ordem. Os nomes recebem os prefixos `START_` e `END_` nos comentários.
- `START_CAPA`/`END_CAPA` é opcional e contém a imagem em Base64.
- Cada capítulo usa `START_CAP_N`/`END_CAP_N`, o título `### Capítulo N: Título` e o comentário `status:ativo` ou `status:arquivado`.
- Personagens são exportados como `- **campo**: valor | **outro_campo**: valor`. Esse formato textual não preserva objetos aninhados; evite `|` e quebras de linha nos valores se precisar reimportar o arquivo.

Preserve os comentários ao editar o livro fora do aplicativo. A importação aceita o formato próprio do LNStudio, com LF ou CRLF, e rejeita marcadores ausentes, duplicados, fora de ordem e blocos de capítulo inválidos. Markdown comum sem esses marcadores não é um formato de importação suportado. Livros compatíveis sem `METADATA` recebem novo ID e têm o próximo número calculado pelos capítulos.

## Dependências e testes

| Biblioteca | Versão | Uso |
| --- | --- | --- |
| Bootstrap | 5.3.2 | Componentes e modais |
| Bootswatch | 5.3.2 | Tema Vapor |
| Alpine.js | 3.13.3 | Estado e vínculos da interface |
| Marked | 18.4.4 | Conversão de Markdown para HTML |
| DOMPurify | 3.5.2 | Sanitização do HTML antes da leitura |
| idb-keyval | 6.3.0 | Acesso ao IndexedDB |
| jsdom | 31.3.0 | Ambiente DOM para testes, apenas em desenvolvimento |

Para executar a suíte, use Node.js 24 ou superior e npm:

```powershell
npm ci
npm test
```

Os testes cobrem processamento e repetição de capítulos, rejeição atômica de respostas inválidas, equivalência do JSON exibido/copiado, exportação/reimportação, sanitização real, mensagens de erro e carregamento da interface com Alpine e as bibliotecas instaladas. O teste de integração substitui os acessos ao CDN pelos arquivos da mesma versão em `node_modules`, evitando dependência da rede durante a execução. O jsdom verifica comportamento e vínculos do DOM; não substitui uma inspeção visual em navegador.

Ao atualizar uma biblioteca, altere a versão exata em `package.json`, a URL correspondente em `index.html` e a tabela acima; execute `npm install` para atualizar o lockfile e depois `npm test`. Os testes conferem a correspondência entre as URLs, o manifesto e o lockfile.

## Mensagens de erro

Erros identificam o caminho do campo e o formato esperado, por exemplo `capitulo.conteudo_markdown` ou `ganchos_pendentes[1]`. Na importação, a mensagem informa o marcador ausente ou duplicado. Erros permanecem visíveis até serem fechados; notificações de sucesso desaparecem automaticamente.

O HTML de leitura passa por uma lista permitida de elementos e atributos no DOMPurify. Se o sanitizador estiver indisponível, o capítulo não é renderizado como HTML.

As próximas propostas de evolução estão em [PENDENCIAS.md](PENDENCIAS.md).
