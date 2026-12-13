# Gestão de Produtos

**Demonstração:** Frontend de portfólio; requer configuração própria do serviço de dados para as funções integradas.

**Validações:** [GitHub Actions](https://github.com/pedrodenadai29/product-information-management/actions)

## Visão geral

Aplicação web para centralizar o cadastro e o acompanhamento das revisões do portfólio de produtos, com consulta por categoria, anexos técnicos e indicadores de conclusão.

## Funcionalidades

- Cadastro e consulta de produtos por categoria.
- Acompanhamento independente das etapas de cadastro, primeira revisão e segunda revisão.
- Indicadores de quantidade e percentual concluído por etapa e no consolidado.
- Filtros, pesquisa, anexos técnicos, notas e gráficos.
- Sincronização com Supabase e cache local para continuidade quando a sincronização falha.

## Tecnologias e arquitetura

HTML5, CSS3 e JavaScript; Supabase JS e PostgreSQL para autenticação, consulta e atualização; armazenamento local do navegador para cache e estado de revisão; bibliotecas de interface e gráficos carregadas pelo HTML.

## Configuração e execução

Copie `config.example.js` para `config.js`, preencha URL e chave pública/publishable do projeto Supabase autorizado e configure RLS e permissões. Nunca utilize `service_role` no frontend. Para servir o frontend localmente, utilize Python 3 instalado e execute na raiz do projeto:

```bash
python -m http.server 8000
```

Acesse `http://localhost:8000`.

## Dados, segurança e privacidade

Os arquivos `produtos_rows.sql` e `produtos_rows.csv` da origem são exportações de dados e não foram incluídos. O repositório contém código e configuração-modelo, não uma cópia da base operacional. A chave pública do Supabase não substitui RLS; valide políticas de leitura/escrita e permissões de anexos no banco.

## Testes e documentação

Consulte `PROJECT_CONTEXT.md` e `CHANGELOG.md`.

## Estrutura principal

- `index.html`: interface, modais, abas e bibliotecas.
- `style.css`: layout e temas.
- `script.js`: sincronização, cache, cadastros, revisões, anexos, notas e indicadores.
- `config.example.js`: modelo de configuração.
- `procedimento_especifico.png`: recurso visual de apoio.
