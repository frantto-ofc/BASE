# Studio Finance

Sistema completo de gestão financeira e administrativa para **designers, freelancers e estúdios criativos** — offline-first, com interface no padrão dos melhores SaaS (Linear, Notion, Stripe, Vercel).

> O template Elementor que existia neste repositório continua documentado em [`README-elementor.md`](README-elementor.md).

## Como rodar

```bash
npm install
npm run dev        # desenvolvimento (http://localhost:5173)
npm run build      # build de produção em dist/
npm run preview    # serve o build localmente
```

O app funciona 100% offline: os dados ficam no navegador (localStorage + IndexedDB) e o build usa rotas em hash (`#/`), podendo ser servido de qualquer caminho estático.

## Módulos

| Módulo | O que faz |
|---|---|
| **Dashboard** | Valor líquido do mês, recebido no mês, contas a receber, despesas, impostos estimados, lucro líquido, meta mensal com progresso, projetos ativos (quantidade e valor), ranking dos 3 projetos mais lucrativos, vencimentos em 7 dias, parcelas em atraso, fluxo financeiro mensal e Receita × Despesas |
| **Clientes** | Cadastro completo (nome, empresa, e-mail, telefone, WhatsApp, CPF/CNPJ, endereço, observações), busca, filtros, edição/exclusão, e visão por cliente com projetos vinculados, histórico financeiro, pagamentos realizados e parcelas pendentes |
| **Projetos** | Nome, cliente, valor, datas, status (Briefing → Em andamento → Aprovação → Finalizado / Cancelado), % de andamento, responsável e categoria. Por projeto: controle financeiro (total, recebido, pendente, custos, lucro, margem), despesas individuais com comprovante, parcelas com pagamentos **parciais** e documentos anexados |
| **Documentos** | Contratos, briefings, notas fiscais, comprovantes, arquivos, PDFs e imagens — armazenados no IndexedDB, organizados dentro do projeto, com visualização e download |
| **Despesas** | Fixas (Internet, Adobe, Energia, Aluguel, Contador, Ferramentas…) e variáveis (Freelancers, Impressões, Transporte, Equipamentos, Alimentação, Marketing…), com categoria, valor, data, forma de pagamento, projeto relacionado, observações e comprovante |
| **Receitas** | Receitas avulsas com cliente, projeto, valor, data, status e categoria |
| **Impostos** | Tipo de tributação (MEI, Simples, Lucro Presumido, Autônomo, personalizado), percentual configurável e reserva calculada automaticamente (mês/ano + detalhamento mensal), refletida no dashboard |
| **Relatórios** | Receita mensal/anual, despesas por categoria, lucro, fluxo de caixa com acumulado, receita por cliente e rentabilidade por projeto — com filtros de período e exportação |
| **Pesquisa global** | `Ctrl/Cmd + K` busca clientes, projetos, parcelas, despesas, receitas e documentos |
| **Notificações** | Parcelas vencendo/atrasadas, entregas próximas/atrasadas, meta mensal atingida e impostos a pagar — derivadas dos dados, com dispensa persistente |
| **Configurações** | Meta mensal, percentual de imposto, nome do estúdio, logotipo, tema claro/escuro/sistema, moeda (BRL/USD/EUR) e idioma (pt-BR/en-US) |
| **Importar/Exportar** | Backup completo em JSON (inclui documentos anexados), importação de backup, CSV por módulo, Excel (.xls multi-planilha) e PDF (janela de impressão formatada) |

## Arquitetura

```
src/
├── types/        # Modelo de domínio (entidades serializáveis, com timestamps p/ sync)
├── i18n/         # Dicionários pt-BR / en-US
├── utils/        # Datas, formatação (Intl), ids, exportações
├── storage/      # ⭐ Camada de persistência plugável
│   ├── adapter.ts      # Interfaces StorageAdapter / FileStorageAdapter
│   ├── localAdapter.ts # localStorage (entidades) + migração de schema
│   └── fileStore.ts    # IndexedDB (documentos e comprovantes)
├── store/        # Store reativo (useSyncExternalStore), ações e seletores puros
├── components/   # UI (design system próprio), gráficos SVG, formulários, layout
└── pages/        # Dashboard, Clientes, Projetos, Despesas, Receitas, Impostos, Relatórios, Configurações
```

### Pronto para sincronização futura

Toda a persistência passa pelas interfaces `StorageAdapter`/`FileStorageAdapter` (`src/storage/adapter.ts`), escolhidas em um único ponto (`src/storage/index.ts`). Para hospedar com banco de dados online basta implementar as mesmas interfaces sobre uma API HTTP — nenhuma tela precisa mudar. As entidades já carregam `createdAt`/`updatedAt` para resolução de conflitos *last-write-wins*.

### Decisões técnicas

- **React 18 + TypeScript (strict) + Vite** — sem dependências pesadas; gráficos são SVG próprios com tooltips e paleta validada para daltonismo (ΔE > 96 entre séries nos dois temas).
- **Status de parcela sempre derivado** (pago/parcial/pendente/atrasado calculados de pagamentos + vencimento) — nunca fica desatualizado.
- **Valores monetários** aceitam `1.234,56` e `1234.56`; exibição via `Intl.NumberFormat` na moeda configurada.
- **Notificações são derivações puras** dos dados; apenas as dispensas do usuário são persistidas.
