# Facchini — Gestão de Produtos

Aplicação web para centralizar o cadastro e o acompanhamento das revisões do portfólio de produtos, com consulta por categoria, anexos técnicos e indicadores de conclusão.

## Funcionalidades

- Cadastro e consulta de produtos por categoria.
- Acompanhamento independente de três etapas: cadastro, primeira revisão e segunda revisão.
- Indicadores de quantidade e percentual concluído por etapa e no consolidado.
- Filtros e pesquisa de produtos.
- Anexação de imagens e documentos PDF às fichas dos produtos.
- Notas associadas aos produtos.
- Gráficos e painéis de acompanhamento.
- Sincronização com Supabase e cache local para apoiar a continuidade das operações quando a sincronização falha.

## Tecnologias

- HTML5, CSS3 e JavaScript.
- Supabase JS para autenticação, consulta e atualização dos dados.
- PostgreSQL/Supabase como persistência central.
- Armazenamento local do navegador para cache e estado de revisão.
- Bibliotecas de interface e gráficos carregadas pelo HTML.

## Configuração

O arquivo `config.js` contém a configuração local do Supabase e não deve ser versionado.

1. Copie `config.example.js` para `config.js`.
2. Preencha `SUPABASE_URL` e `SUPABASE_KEY` com a URL e a chave pública/publishable do projeto autorizado.
3. Configure as políticas de acesso no Supabase. Não utilize uma chave `service_role` no frontend.
4. Abra a aplicação por um servidor HTTP local ou pelo ambiente de hospedagem previsto.

Exemplo de servidor estático:

```bash
python -m http.server 8000
```

Acesse `http://localhost:8000`.

## Dados e segurança

Os arquivos `produtos_rows.sql` e `produtos_rows.csv` existentes na pasta de origem são exportações de dados e não foram incluídos nesta versão do repositório. O repositório contém o código e a configuração-modelo, não uma cópia da base operacional.

A chave pública do Supabase não substitui RLS. Antes de utilizar o sistema em outro ambiente, valide autenticação, políticas de leitura/escrita, permissões de anexos e regras de acesso no banco.

## Estrutura

- `index.html`: interface, modais, abas e carregamento de bibliotecas.
- `style.css`: layout e temas.
- `script.js`: sincronização, cache, cadastros, revisões, anexos, notas e indicadores.
- `config.example.js`: modelo de configuração local.
- `procedimento_especifico.png`: recurso visual de apoio.

Consulte [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) e [CHANGELOG.md](CHANGELOG.md).
