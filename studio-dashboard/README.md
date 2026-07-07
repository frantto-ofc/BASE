# Studio Dashboard — Gestão Financeira para Estúdios Criativos

Painel financeiro e operacional (React + Vite + Tailwind) para estúdios de design:
clientes, projetos, receitas/despesas, relatórios e configurações. Todos os dados
são persistidos localmente no navegador (`localStorage`).

## Rodando o projeto

```bash
npm install
npm run dev      # ambiente de desenvolvimento (http://localhost:5173)
npm run build    # build de produção em dist/
npm run preview  # serve o build de produção
```

## Funcionalidades (tudo funcional)

- **Dashboard** — KPIs do mês (líquido, recebido, despesas, a receber), meta,
  projetos ativos e pendências. Botões **Nova Transação** (abre o formulário) e
  **Exportar Relatório** (baixa CSV do mês). Cards de projeto e pendências navegam.
- **Clientes** — criar, editar e excluir; busca por nome/empresa/documento/e-mail
  e filtro por status; status refletido no badge.
- **Projetos** — criar, editar e excluir; filtro por status; métricas de recebido,
  custos e margem calculadas a partir das transações vinculadas.
- **Financeiro** — nova receita/despesa, editar, excluir e alternar pago/pendente
  (clique no badge); abas Todas/Receitas/Despesas + filtro por status; totais.
- **Relatórios** — receitas x despesas por mês, despesas por categoria, lucro por
  projeto e exportação CSV completa.
- **Configurações** — nome do estúdio, meta, imposto, tributação e **tema
  (claro/escuro)**; **backup** (baixar/restaurar JSON) e restaurar dados de exemplo.
- **Topbar** — busca global (Ctrl+K) sobre clientes/projetos/transações, sino de
  notificações (pendências) e alternância de tema. Sidebar responsiva no mobile.

## Stack

- React 18, Vite 5, Tailwind CSS 3, lucide-react.
