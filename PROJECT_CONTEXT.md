# PROJECT_CONTEXT — Gestão de Produtos

## Baseline

- Fonte: pasta `facchini-produtos` do Google Drive.
- Repositório: `pedrodenadai29/detalhes-dos-produtos`.
- Aplicação frontend em HTML, CSS e JavaScript.

## Finalidade

Centralizar informações de produtos, anexos técnicos e acompanhamento do ciclo de cadastro/revisão.

## Arquitetura e módulos

- `index.html`: estrutura de interface, modais, abas e bibliotecas.
- `style.css`: estilos e responsividade.
- `script.js`: cliente Supabase, carregamento de produtos, cache, indicadores, filtros, anexos, notas e sincronização.
- `config.js`: configuração local do projeto Supabase; deve permanecer fora do Git.
- `config.example.js`: modelo sem credenciais.

## Fluxo de revisão

O sistema mantém estados independentes para:
1. Produtos cadastrados.
2. Primeira revisão.
3. Segunda revisão.

Os indicadores são calculados por etapa e no consolidado. O código sincroniza as marcações com campos específicos do registro e mantém cache local para retomada/sincronização.

## Persistência e integrações

- Supabase/PostgreSQL: fonte central dos produtos e estados de revisão.
- localStorage: cache de dados e marcações pendentes.
- Anexos: URLs de fotos e PDFs vinculadas aos produtos, conforme a configuração do projeto.

## Segurança e limites

- A configuração com URL/chave do Supabase é local e não deve ser commitada.
- O frontend deve utilizar somente chave pública/publishable; nunca inserir `service_role`.
- A segurança efetiva depende das políticas RLS e das permissões de Storage configuradas no Supabase.
- Exportações de dados operacionais foram omitidas do repositório; utilizar dados de teste anonimizados para desenvolvimento.

## Revisão pública de 2026-12-13

A versão atual usa exemplos sintéticos e configuração local nos pontos alterados; relatórios operacionais removidos conforme as limitações documentadas no README.md. SECURITY.md descreve o canal de relato. Os commits antigos não foram reescritos.
