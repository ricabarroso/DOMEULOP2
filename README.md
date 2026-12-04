# Gerador de Documentos Médicos

Aplicação em Next.js para auxiliar a criação de receitas, atestados, pedidos de exames e APAC, além de disponibilizar o PDF original da ficha de Atendimento Anti-Rábico Humano, com foco em uso clínico seguro, organização e privacidade.

## Funcionalidades

- Geração de texto estruturado para receitas médicas
- Inclusão de vários medicamentos por receita, impressos no formato “medicamento/concentração — quantidade” com a posologia logo abaixo
- Data do documento preenchida com a data local atual; cidade/estado é informado manualmente
- Atestado médico com período de afastamento e observações
- Pedido de exames com descrição clínica e orientação de coleta
- APAC com justificativa, procedimentos e critérios de segurança
- Preenchimento dos campos da ficha original de Atendimento Anti-Rábico Humano
- Geração local de uma cópia preenchida sobre o PDF original, mantendo as duas páginas e o layout da ficha
- Consulta automática do estabelecimento pelo código CNES
- Páginas dedicadas para cada tipo de documento
- Modelos PDF com seções visuais para receita, atestado e pedido de exames; a APAC mantém sua estrutura de campos
- Layout das receitas, atestados e pedidos de exames em verde-claro, com opção de incluir logo PNG/JPEG
- Geração de PDF no navegador com abertura da visualização em nova aba
- Sugestões de profissionais e estabelecimentos usados durante a sessão, com dados de paciente e profissional compartilhados entre os documentos
- Busca de medicamentos na página inicial e autocomplete em cada medicamento da receita pelo CATMAT e por registros ativos da Anvisa, com link para a busca do produto no Bulário oficial
- Calculadora aritmética de dose por peso usando parâmetros da bula informados e conferidos pelo profissional
- Receita de medicamento manipulado em texto livre
- Sugestões de pacientes, profissionais e valores salvas somente no navegador e reutilizadas entre sessões
- Aviso explícito sobre privacidade e necessidade de consentimento
- Visualização em tempo real do documento pronto para copiar e usar

## Páginas de documentos

- `/receita` — receita médica
- `/atestado` — atestado médico
- `/pedido-exames` — pedido de exames
- `/apac` — APAC
- `/atendimento-antirrabico` — preenchimento, pré-visualização, impressão e download da ficha de Atendimento Anti-Rábico Humano

O caminho `/atendimento-antirrabico` usa como base, sem alterar o conteúdo impresso, o PDF original indicado pelo usuário e baixado do [portal oficial do SINAN](https://portalsinan.saude.gov.br/images/documentos/Agravos/Atendimento%20Anti-rabico/anti_rabico_v5.pdf), armazenado em `public/atendimento-antirrabico.pdf`. A aplicação coloca os dados digitados sobre uma cópia local desse arquivo para gerar o PDF preenchido. O PDF indica SVS — 27/09/2005; confirme a versão e as orientações vigentes antes de usar.

Nas páginas editáveis, preencha e confira a pré-visualização. Na página antirrábica, preencha os campos correspondentes à ficha e gere o PDF para visualizar, imprimir ou baixar.

## Consulta CNES

Ao informar os 7 dígitos do CNES, a aplicação consulta a API pública de Dados Abertos do Ministério da Saúde e mostra nome, endereço e CEP do estabelecimento, quando disponíveis.

O nome e o endereço são confirmados novamente pela API para o CNES informado; endereços de listas salvas não são usados para preencher documentos. Instituições selecionadas em um documento não substituem a instituição de outro documento. Se um nome corresponder a mais de um CNES, informe o código correto antes de usar o endereço.

Na página APAC, solicitante e executante são estabelecimentos independentes e têm campos e consultas CNES separados. A consulta de um não preenche nem altera os dados do outro. Escolher CNS como documento do profissional solicitante e informar 15 dígitos consulta a busca pública de profissionais do CNES (`/services/profissionais?cns=...`). Quando localizado, o nome do profissional é preenchido para conferência. A consulta é limitada ao CNS do profissional no cadastro público do CNES; o CNS do paciente permanece no formulário e no PDF, sem ser enviado para a API. A geração do PDF também acontece localmente no navegador.

## Busca de medicamentos e cálculo de dose por peso

A busca começa após três letras e combina a [Tabela CATMAT referenciada pela documentação do e-SUS APS](https://integracao.esusaps.bridge.ufsc.tech/ledi/documentacao/referencias/tabela_catmat.html) com um índice compacto de medicamentos registrados e ativos derivado dos [dados abertos de consultas da Anvisa](https://dados.anvisa.gov.br/dados/CONSULTAS/). As sugestões mostram sua origem; o CATMAT fornece princípio ativo, concentração, forma farmacêutica e unidade de fornecimento, enquanto o índice Anvisa acrescenta nome comercial, substância, registro e categoria regulatória. A seleção pode ser enviada ao formulário de receita.

No formulário, as sugestões do catálogo só são pesquisadas após interação com o campo; sair dele ou pressionar Escape fecha a lista. As sugestões nativas de medicamentos salvos continuam disponíveis. Selecionar novamente o mesmo medicamento preserva os detalhes preenchidos; ao trocar por outro, o aplicativo pede confirmação antes de limpar apresentação, posologia e quantidade para evitar associar instruções ao medicamento errado. O CATMAT preenche a apresentação quando os campos de detalhes estão vazios.

Ao selecionar um resultado, o aplicativo oferece a busca no [Bulário Eletrônico da Anvisa](https://consultas.anvisa.gov.br/#/bulario/) e um extrator local para PDF escolhido pelo usuário. O extrator mostra trechos encontrados e número da página, sem enviar nem salvar o arquivo, e não interpreta a bula nem recomenda doses. É limitado a PDFs textuais de até 20 MB e 300 páginas; PDFs digitalizados como imagem exigem OCR, não incluído. Confirme manualmente que o documento corresponde ao produto, registro, versão e apresentação, além de indicação, faixa etária, contraindicações, frequência, duração e limites.

Nem o CATMAT nem o índice tabular da Anvisa fornecem posologia estruturada. A calculadora por peso realiza somente a operação matemática com os valores da bula inseridos e conferidos pelo profissional. Para produtos selecionados pelo registro Anvisa, o cálculo mostra mg por dose, sem volume; a conversão para mL só aparece quando há concentração validada em mg/mL. Confirme unidades e volume mensurável antes de usar.

O índice Anvisa incluído no projeto é derivado do arquivo `TA_CONSULTA_MEDICAMENTOS.CSV` e contém somente registros de medicamentos marcados como ativos. Ele não se atualiza sozinho; regenere-o após baixar uma nova versão do CSV:

```powershell
npm.cmd run catalog:anvisa -- "C:\caminho\TA_CONSULTA_MEDICAMENTOS.CSV"
```

O arquivo compactado em `data/anvisa-medicamentos.json.gz` inclui nome, princípio ativo, registro, processo e categoria; não inclui dados de paciente nem credenciais.

## Importação de dados do paciente pelo SISREG

Nos documentos que têm o bloco "Dados do atendimento" ou "Identificação do paciente" (receita, atestado, pedido de exames, APAC e ficha antirrábica), o botão "Importar do SISREG" oferece um favorito (bookmarklet) para trazer os dados de um paciente já localizado na tela "Consulta ao Cadastro de Pacientes SUS" do SISREG III, usando a própria sessão do usuário logado no portal.

Como usar:

1. Clique em "Importar do SISREG" e arraste o link "Copiar dados do SISREG" para a barra de favoritos do navegador.
2. No SISREG, já logado, abra a consulta de cadastro do paciente pelo CNS.
3. Clique no favorito: ele lê a tela de resultado e copia os dados para a área de transferência (ou mostra um texto para copiar manualmente, se o navegador bloquear o acesso direto).
4. Volte ao aplicativo, cole o conteúdo na caixa de texto do painel "Importar do SISREG" e clique em "Aplicar dados".

Nada é enviado a um servidor nesse processo: o favorito roda inteiramente no navegador do usuário, usando a sessão dele no SISREG, e os dados colados só preenchem os campos do formulário em memória. O uso depende do acesso que o próprio usuário já possui no SISREG e deve respeitar os termos de uso do sistema e o sigilo dos dados de pacientes.

## Regras de privacidade

- O formulário solicita apenas os dados indispensáveis para cada documento.
- Sugere-se evitar armazenamento em planilhas ou canais inseguros.
- Não há busca automática de CPF.
- Os dados preenchidos ficam na memória da sessão. As sugestões salvas de pacientes, profissionais, estabelecimentos e valores ficam somente no armazenamento local do navegador, não são enviadas a um servidor e podem ser apagadas na página inicial. Em dispositivo compartilhado, use um perfil privado do navegador e apague os dados ao terminar.
- O PDF da bula é lido no navegador do usuário; o arquivo e o texto extraído não são enviados nem salvos pelo aplicativo.
- A página de atendimento antirrábico não consulta nem transmite dados clínicos; a ficha preenchida é gerada localmente no navegador e não é salva pela aplicação.
- A unidade notificadora e o CNES da ficha antirrábica são independentes do estabelecimento usado em receitas, atestados, pedidos de exames e APAC.
- A consulta de CNS é somente para identificar profissionais na fonte pública do CNES; dados de pacientes não são pesquisados nem enviados a esse serviço.
- O uso de CNES e CNS deve seguir as regras de acesso e privacidade da instituição.

## Como executar

```bash
npm ci
npm run dev
```

A aplicação fica disponível em `http://localhost:3000`. O projeto requer uma versão do Node.js compatível com Next.js 16 (20.9 ou superior).

## Build

```bash
npm run build
```
