# TM Finanças — Gestão financeira para designers e estúdios

Sistema completo de gestão financeira pensado para designers freelancers e
estúdios de design. Sem instalação, sem servidor, sem dependências: é um app
web estático que roda direto no navegador.

## Como usar

Abra o arquivo **`index.html`** em qualquer navegador moderno (Chrome, Edge,
Firefox, Safari). Pronto — não precisa de servidor nem de build.

> Opcional: para servir localmente, `python3 -m http.server` dentro desta
> pasta e acesse `http://localhost:8000`.

Na primeira abertura o sistema carrega **dados de exemplo** (5 clientes e ~50
lançamentos dos últimos 6 meses) para você explorar o dashboard. Quando quiser
começar de verdade, clique em **"Remover dados de exemplo"** no rodapé — seus
próprios registros são preservados.

## Funcionalidades

### 📊 Dashboard
- **KPIs do período**: receitas recebidas, despesas, saldo e valores a receber,
  com variação percentual vs. o período anterior;
- **Fluxo de caixa**: gráfico de colunas comparando receitas × despesas por mês,
  com tooltip interativo e tabela de dados acessível;
- **Despesas por categoria**: ranking com valores e percentuais;
- **Lançamentos recentes** do período;
- Filtro de período (este mês, mês passado, 3/6 meses, ano, tudo) que escopa
  todos os números da tela de uma vez.

### 👥 Clientes
- Cadastro com nome, empresa, e-mail, telefone e observações;
- Busca instantânea;
- Totais por cliente: nº de lançamentos, valor recebido e valor a receber;
- Ao excluir um cliente, os lançamentos vinculados são preservados (ficam sem
  cliente).

### 💸 Lançamentos
- Receitas e despesas com descrição, valor, data, categoria, cliente e status
  (pago / pendente);
- Categorias específicas para estúdios de design (retainer, freelancers,
  software & assinaturas, impostos, equipamentos…);
- Alternância rápida de status clicando no badge;
- Filtros combináveis: tipo, status, mês e busca por texto.

### 💾 Dados
- Tudo fica salvo no **localStorage** do navegador — nada sai da sua máquina;
- **Exportar / importar** backup em JSON pelo rodapé;
- Valores monetários armazenados em **centavos (inteiros)** — sem erros de
  arredondamento de ponto flutuante.

## Estrutura

```
gestao-financeira/
├── index.html        # estrutura da aplicação (SPA com rotas por hash)
├── css/styles.css    # tema escuro com a identidade do estúdio
└── js/app.js         # estado, armazenamento, telas e gráficos (SVG puro)
```

## Notas técnicas

- **Zero dependências** — HTML, CSS e JavaScript puros; gráficos desenhados em
  SVG nativo.
- **Identidade visual** — mesma paleta do site do estúdio (verde `#D5FF40`,
  fundo `#111`, fonte Manrope com fallback para a fonte do sistema).
- **Cores de dados validadas para daltonismo** — as séries do gráfico
  (receitas `#7d9c11`, despesas `#9085e9`) foram checadas para separação sob
  deuteranopia/tritanopia e contraste ≥ 3:1 sobre o fundo escuro; status
  (pago/pendente) sempre acompanham ícone + texto, nunca só cor.
- **Acessibilidade** — tooltips também no foco de teclado, tabela de dados
  alternativa para o gráfico, `aria-label` nas ações e validação com mensagens
  de erro anunciadas.
- **Segurança** — todo conteúdo digitado é inserido no DOM via `textContent`
  (imune a injeção de HTML).
