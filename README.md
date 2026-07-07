# Thiago Medeiros — Template Elementor (JSON)

> 💰 **Novo:** [`gestao-financeira/`](gestao-financeira/) — sistema de gestão
> financeira para designers e estúdios (dashboard, clientes e lançamentos).
> Basta abrir `gestao-financeira/index.html` no navegador. Veja o
> [README do sistema](gestao-financeira/README.md).

Recriação do site (export do Framer) como um **template de página do Elementor**, montado com
**Containers (Flexbox) + Widgets nativos** — tudo editável direto no editor, sem código.

## Arquivo

- **`thiago-medeiros-elementor.json`** → o template pronto para importar.
- `gen.py` → script Python que gera o JSON (para regerar/ajustar em massa).

## Como instalar no Elementor

Você pode importar de duas formas:

**A) Como Modelo (recomendado)**
1. No WordPress: **Elementor → Modelos → Modelos Salvos**.
2. Clique em **Importar Modelos** (ícone de seta ↑ no topo).
3. Selecione `thiago-medeiros-elementor.json` e confirme.
4. Abra a página onde quer usar e, no editor Elementor, use o ícone da pasta
   (**Adicionar Modelo**) → aba **Meus Modelos** → **Inserir**.

**B) Direto numa página**
1. Crie/edite uma página com **Editar com Elementor**.
2. Ícone da pasta (**Adicionar Modelo**) → **Importar** → escolha o JSON → **Inserir**.

> Requisitos: Elementor 3.x (grátis). Só usa widgets nativos: *Heading, Text Editor,
> Button, Accordion, Divider, Spacer* + Containers Flexbox. Não precisa do Elementor Pro.

## O que está incluído (seções)

1. **Header** — logo, menu e botão de contato
2. **Hero** — título, subtítulo e CTA "Conheça meu trabalho"
3. **Ticker/Números** — 5+ anos, >98%, 130, +250
4. **Projetos** — "Misturo criatividade com resultado" + cards de projeto
5. **Ferramentas** — Figma 90%, WordPress/Elementor 70%, Framer 60%, Photoshop 60% (com barras)
6. **Processo** — 4 etapas (Descoberta → Planejamento → Desenvolvimento → Entrega) + cards de números
7. **Depoimentos** — cards de avaliação 5.0
8. **FAQ** — accordion com 6 perguntas
9. **Contato** — botões Instagram / Behance / Entre em contato
10. **Footer** — CTA "Vamos criar algo extraordinário juntos" + WhatsApp

## Ajustes finos (depois de importar)

- **Fontes:** o template usa **Manrope** (Google Font já disponível no Elementor). O Framer
  usava SF Pro Display; se quiser o visual idêntico, troque a família em cada widget ou defina
  Manrope como fonte global em **Elementor → Configurações do Site → Tipografia**.
- **Cores globais:** verde primário `#D5FF40` / `#82FF1F`, texto `#2F2F2F`, fundo escuro `#111111`.
  Recomendo cadastrá-las em **Configurações do Site → Cores Globais** para trocar tudo de uma vez.
- **Imagens:** o export não traz as imagens do Framer (avatar, capas de projeto). Suba as suas
  em **Mídia** e adicione widgets *Imagem* nos cards, ou defina imagem de fundo nos containers.
- **Links:** botões já apontam para Instagram/Behance/WhatsApp reais; ajuste se necessário.

## Regerar o JSON

```bash
python3 gen.py   # escreve thiago-medeiros-elementor.json
```

Edite textos, cores e seções direto no `gen.py` e rode de novo.
