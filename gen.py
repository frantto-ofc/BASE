#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Gera um template de PAGINA do Elementor (Flexbox: containers + widgets)
a partir do site do Thiago Medeiros (export do Framer).
Saida: thiago-medeiros-elementor.json  -> importar em Elementor > Modelos > Importar
"""
import json, random, string

# ---- paleta (tokens do Framer) ----
ACCENT   = "#D5FF40"   # verde limao (primary)
ACCENT2  = "#82FF1F"   # verde vivo
TEXT     = "#2F2F2F"   # texto escuro
DARK     = "#111111"   # fundo escuro
DARK2    = "#161616"
CARD_DK  = "#121212"
WHITE    = "#FFFFFF"
LIGHT    = "#F8F8F8"
MUTE_D   = "#2F2F2F80" # texto suave escuro (~50%)
MUTE_W   = "#FFFFFF99" # texto suave branco (~60%)
FONT     = "Manrope"

_used = set()
def wid():
    while True:
        s = ''.join(random.choices("abcdef0123456789", k=7))
        if s not in _used:
            _used.add(s); return s

def fs(px):   return {"unit": "px", "size": px, "sizes": []}
def em(v):    return {"unit": "em", "size": v, "sizes": []}
def pxg(t=0,r=0,b=0,l=0,linked=False):
    return {"unit":"px","top":str(t),"right":str(r),"bottom":str(b),"left":str(l),"isLinked":linked}

def typ(prefix, size=None, weight=None, lh=None, ls=None, family=FONT):
    """gera chaves de tipografia com o prefixo do controle"""
    d = {f"{prefix}_typography": "custom", f"{prefix}_font_family": family}
    if size   is not None: d[f"{prefix}_font_size"]     = fs(size)
    if weight is not None: d[f"{prefix}_font_weight"]    = str(weight)
    if lh     is not None: d[f"{prefix}_line_height"]    = lh
    if ls     is not None: d[f"{prefix}_letter_spacing"] = {"unit":"px","size":ls,"sizes":[]}
    return d

# ---- construtores ----
def container(children, settings=None, inner=True):
    return {
        "id": wid(), "elType": "container",
        "settings": settings or {},
        "elements": children,
        "isInner": inner,
    }

def widget(wtype, settings):
    return {"id": wid(), "elType": "widget", "settings": settings,
            "elements": [], "widgetType": wtype}

def heading(text, tag="h2", color=TEXT, size=None, weight=600, lh=None, ls=-1, align=None, extra=None):
    s = {"title": text, "header_size": tag, "title_color": color}
    s.update(typ("typography", size=size, weight=weight, lh=lh, ls=ls))
    if align: s["align"] = align
    if extra: s.update(extra)
    return widget("heading", s)

def text(html, color=TEXT, size=16, weight=500, lh=None, align=None, extra=None):
    s = {"editor": html, "text_color": color}
    s.update(typ("typography", size=size, weight=weight, lh=lh))
    if align: s["align"] = align
    if extra: s.update(extra)
    return widget("text-editor", s)

def button(txt, url="#", bg=ACCENT2, color=TEXT, size=16, radius=35, extra=None):
    s = {
        "text": txt, "link": {"url": url, "is_external": "", "nofollow": ""},
        "background_color": bg, "button_text_color": color,
        "border_radius": pxg(radius,radius,radius,radius,True),
        "text_padding": pxg(16,26,16,26),
    }
    s.update(typ("typography", size=size, weight=600, ls=-0.5))
    if extra: s.update(extra)
    return widget("button", s)

def spacer(px): return widget("spacer", {"space": fs(px)})

def divider(color="#26262640"):
    return widget("divider", {"color": color, "weight": fs(1), "gap": fs(0)})

# ---------- SECTION helper ----------
def section(children, bg=None, pad_y=100, gap=40, max_w=1140, align="center",
            direction="column", extra_outer=None):
    outer_s = {
        "content_width": "full",
        "flex_direction": "column",
        "flex_align_items": "center",
        "padding": pxg(pad_y,20,pad_y,20),
    }
    if bg:
        outer_s["background_background"] = "classic"
        outer_s["background_color"] = bg
    if extra_outer: outer_s.update(extra_outer)

    inner_s = {
        "content_width": "boxed",
        "flex_direction": direction,
        "flex_align_items": align,
        "flex_gap": {"unit":"px","size":gap,"column":str(gap),"row":str(gap)},
        "width": {"unit":"%","size":100,"sizes":[]},
        "max_width": fs(max_w),
    }
    inner = container(children, inner_s, inner=True)
    return container([inner], outer_s, inner=False)

# tag "pill" (ex: {01} — Projetos em destaque)
def eyebrow(txt, color=MUTE_D):
    dot = widget("text-editor", {
        "editor": "<span></span>",
        "background_color": ACCENT2,
        "border_radius": pxg(50,50,50,50,True),
        "width": {"unit":"px","size":10,"sizes":[]},
        "height": {"unit":"px","size":10,"sizes":[]},
        "_element_width": "initial",
    })
    label = text(f"<p>{txt}</p>", color=color, size=17, weight=600, extra={"_element_width":"auto"})
    row = container([dot, label], {
        "flex_direction": "row",
        "flex_align_items": "center",
        "flex_gap": {"unit":"px","size":10,"column":"10","row":"10"},
        "width": {"unit":"%","size":100,"sizes":[]},
    })
    return row

# ---------- SKILL CARD ----------
def skill_card(title, desc, pct):
    bar_fill = container([], {
        "background_background":"classic","background_color":ACCENT2,
        "height": fs(8), "border_radius": pxg(10,10,10,10,True),
        "width": {"unit":"%","size":pct,"sizes":[]},
    })
    bar_bg = container([bar_fill], {
        "background_background":"classic","background_color":"#E4E4E4",
        "height": fs(8), "border_radius": pxg(10,10,10,10,True),
        "width": {"unit":"%","size":100,"sizes":[]},
        "padding": pxg(0,0,0,0),
    })
    body = container([
        heading(title, tag="h3", color=TEXT, size=22, weight=600, ls=-1),
        text(f"<p>{desc}</p>", color=MUTE_D, size=16, weight=500, lh=em(1.4)),
        text(f"<p>{pct}%</p>", color=TEXT, size=13, weight=700),
        bar_bg,
    ], {
        "flex_direction":"column",
        "flex_gap":{"unit":"px","size":14,"column":"14","row":"14"},
        "width":{"unit":"%","size":100,"sizes":[]},
    })
    return container([body], {
        "background_background":"classic","background_color":WHITE,
        "border_radius": pxg(14,14,14,14,True),
        "padding": pxg(34,34,34,34,True),
        "border_border":"solid","border_width":pxg(1,1,1,1,True),"border_color":"#EAEAEA",
        "width":{"unit":"%","size":100,"sizes":[]},
        "_flex_grow": 1,
    })

# ---------- PROCESS STEP ----------
def process_step(num, badge, title, items):
    li = []
    for k,v in items:
        li.append(container([
            text(f"<p><strong>{k}</strong> {v}</p>", color=MUTE_W, size=15, weight=500, lh=em(1.4),
                 extra={"_element_width":"initial"})
        ], {"width":{"unit":"%","size":100,"sizes":[]}}))
    left = container([
        button(badge, url="#", bg="rgba(255,255,255,0)", color=WHITE, radius=27,
               extra={"border_border":"solid","border_width":pxg(1,1,1,1,True),
                      "border_color":"#FFFFFF33"})
    ], {"flex_direction":"row","_flex_grow":0,"_element_width":"auto"})
    numrow = container([
        text("<p>/</p>", color=ACCENT2, size=36, weight=700),
        text(f"<p>{num}</p>", color=WHITE, size=36, weight=700),
    ], {"flex_direction":"row","flex_gap":{"unit":"px","size":2,"column":"2","row":"2"}})
    right = container([
        numrow,
        heading(title, tag="h3", color=WHITE, size=24, weight=600, ls=-1),
        container(li, {"flex_direction":"column",
                       "flex_gap":{"unit":"px","size":12,"column":"12","row":"12"},
                       "width":{"unit":"%","size":100,"sizes":[]}}),
    ], {"flex_direction":"column",
        "flex_gap":{"unit":"px","size":20,"column":"20","row":"20"},
        "_flex_grow":1,"width":{"unit":"%","size":100,"sizes":[]}})
    row = container([left, right], {
        "flex_direction":"row",
        "flex_gap":{"unit":"px","size":56,"column":"56","row":"56"},
        "width":{"unit":"%","size":100,"sizes":[]},
        "padding": pxg(40,0,40,0),
        "border_border":"solid","border_width":pxg(1,0,0,0),"border_color":"#FFFFFF1A",
    })
    return row

# ---------- REVIEW CARD ----------
def review_card(quote, name, handle):
    return container([
        container([
            text("<p>5.0 <span>/ 5</span></p>", color=WHITE, size=14, weight=600,
                 extra={"_element_width":"auto"}),
            text("<p>★★★★★</p>", color=ACCENT2, size=14, extra={"_element_width":"auto"}),
        ], {"flex_direction":"row","flex_align_items":"center",
            "flex_gap":{"unit":"px","size":8,"column":"8","row":"8"}}),
        heading(quote, tag="h3", color=WHITE, size=20, weight=500, lh=em(1.35), ls=-1),
        container([
            text(f"<p>{name}</p>", color=WHITE, size=15, weight=600, extra={"_element_width":"initial"}),
            text(f"<p>{handle}</p>", color=MUTE_W, size=15, weight=500, extra={"_element_width":"initial"}),
        ], {"flex_direction":"column"}),
    ], {
        "background_background":"classic","background_color":CARD_DK,
        "border_radius": pxg(14,14,14,14,True),
        "padding": pxg(34,34,34,34,True),
        "border_border":"solid","border_width":pxg(1,1,1,1,True),"border_color":"#FFFFFF1A",
        "flex_direction":"column",
        "flex_gap":{"unit":"px","size":20,"column":"20","row":"20"},
        "width":{"unit":"%","size":100,"sizes":[]},
        "_flex_grow":1,
    })

# ---------- STAT CARD ----------
def stat_card(big, small, bg=WHITE, color=TEXT, border="#E0E0E0"):
    return container([
        heading(big, tag="h3", color=color, size=64, weight=400, ls=-2),
        container([
            text(f"<p>{small}</p>", color=color, size=20, weight=600, align="right",
                 extra={"_element_width":"initial"}),
        ], {"flex_direction":"column","flex_align_items":"flex-end",
            "width":{"unit":"%","size":100,"sizes":[]}}),
    ], {
        "background_background":"classic","background_color":bg,
        "border_radius": pxg(14,14,14,14,True),
        "padding": pxg(30,30,30,30,True),
        "border_border":"solid","border_width":pxg(1,1,1,1,True),"border_color":border,
        "flex_direction":"column","flex_justify_content":"space-between",
        "min_height": fs(220),
        "width":{"unit":"%","size":100,"sizes":[]},
        "_flex_grow":1,
    })

# =====================================================================
# MONTAGEM DAS SECOES
# =====================================================================
content = []

# --- HEADER ---
logo = heading("Medeiros", tag="h3", color=TEXT, size=22, weight=700, ls=-1,
               extra={"_element_width":"auto"})
menu = container([
    text('<p><a href="#projetos">Projetos</a></p>', color=TEXT, size=17, weight=600, extra={"_element_width":"auto"}),
    text('<p><a href="#contato">Sobre &amp; Contato</a></p>', color=TEXT, size=17, weight=600, extra={"_element_width":"auto"}),
], {"flex_direction":"row","flex_gap":{"unit":"px","size":38,"column":"38","row":"38"},
    "flex_align_items":"center","_element_width":"auto"})
cta = button("Contato", url="#contato", bg=TEXT, color=WHITE, radius=30, size=15,
             extra={"_element_width":"auto"})
header_inner = container([logo, menu, cta], {
    "content_width":"boxed","flex_direction":"row",
    "flex_justify_content":"space-between","flex_align_items":"center",
    "width":{"unit":"%","size":100,"sizes":[]},"max_width":fs(1320),
})
content.append(container([header_inner], {
    "content_width":"full","flex_direction":"row","flex_justify_content":"center",
    "background_background":"classic","background_color":WHITE,
    "padding": pxg(24,20,24,20),
    "border_border":"solid","border_width":pxg(0,0,1,0),"border_color":"#0000001A",
}, inner=False))

# --- HERO ---
hero_head = heading(
    "Vamos criar algo extraordinário juntos. Algo que marque, converta e venda.",
    tag="h1", color=TEXT, size=64, weight=600, lh=em(1.15), ls=-2)
hero_sub = text(
    "<p>Cada detalhe conta. Cada pixel tem um propósito. O design certo transforma seu lançamento em uma máquina de resultados.</p>",
    color=MUTE_D, size=22, weight=500, lh=em(1.5))
hero_btn = button("Conheça meu trabalho", url="#projetos", bg=ACCENT2, color=TEXT, radius=35, size=18)
content.append(section([hero_head, hero_sub, hero_btn], bg=LIGHT, pad_y=120, gap=30,
                       max_w=1000, align="flex-start"))

# --- TICKER (stats) ---
def tick(v,l):
    return container([
        text(f"<p><span style='color:{ACCENT2}'>{v}</span> /</p>", color=ACCENT2, size=30, weight=700, extra={"_element_width":"auto"}),
        text(f"<p>{l}</p>", color=WHITE, size=30, weight=700, extra={"_element_width":"auto"}),
    ], {"flex_direction":"row","flex_align_items":"center",
        "flex_gap":{"unit":"px","size":8,"column":"8","row":"8"},"_element_width":"auto"})
ticker = container([
    tick("5+","anos de experiência"),
    tick(">98%","avaliações positivas"),
    tick("130","clientes satisfeitos"),
    tick("+250","lançamentos"),
], {"content_width":"boxed","flex_direction":"row","flex_wrap":"wrap",
    "flex_justify_content":"space-between","flex_align_items":"center",
    "flex_gap":{"unit":"px","size":40,"column":"40","row":"20"},
    "width":{"unit":"%","size":100,"sizes":[]},"max_width":fs(1320)})
content.append(container([ticker], {
    "content_width":"full","flex_direction":"row","flex_justify_content":"center",
    "background_background":"classic","background_color":DARK2,
    "padding": pxg(30,20,30,20),
}, inner=False))

# --- PROJETOS ---
proj_heading = heading('Misturo <span style="color:%s">criatividade</span> com resultado.' % ACCENT,
                       tag="h2", color=WHITE, size=64, weight=400, lh=em(1.1), ls=-2)
def project_card(cat, date, title, services, url="#"):
    top = container([
        text(f'<p><span style="color:{ACCENT2}">&#123;</span> {cat} <span style="color:{ACCENT2}">&#125;</span></p>',
             color=WHITE, size=17, weight=600, extra={"_element_width":"auto"}),
        text(f"<p>{date}</p>", color="#999999", size=17, weight=600, extra={"_element_width":"auto"}),
    ], {"flex_direction":"row","flex_justify_content":"space-between","width":{"unit":"%","size":100,"sizes":[]}})
    body = container([
        top,
        heading(title, tag="h3", color=WHITE, size=30, weight=400, lh=em(1.2), ls=-1),
        text(f"<p>{services}</p>", color=MUTE_W, size=16, weight=600),
    ], {"flex_direction":"column",
        "flex_gap":{"unit":"px","size":20,"column":"20","row":"20"},
        "width":{"unit":"%","size":100,"sizes":[]}})
    return container([body], {
        "background_background":"classic","background_color":DARK,
        "border_radius": pxg(0,0,0,0),
        "padding": pxg(60,30,60,30),
        "border_border":"solid","border_width":pxg(1,0,1,1),"border_color":"#262626",
        "flex_direction":"column","width":{"unit":"%","size":100,"sizes":[]},
        "_flex_grow":1,"link":{"url":url},
    })
proj_grid = container([
    project_card("Lançamento","31/05/2024","Comunidade Carol Cantelli","Identidade Visual e Landing Page"),
    project_card("Lançamento","08/08/2024","Stella Sadério","Identidade Visual e Landing Page"),
    project_card("Identidade Visual","14/11/2025","Orayon. O elo entre o humano e a IA","Identidade Visual"),
    project_card("Identidade Visual","01/12/2025","A Next.ia cria sistemas que trabalham por você.","Identidade Visual"),
], {"content_width":"boxed","flex_direction":"row","flex_wrap":"wrap",
    "flex_gap":{"unit":"px","size":0,"column":"0","row":"0"},
    "width":{"unit":"%","size":100,"sizes":[]},"max_width":fs(1320)})
proj_btn = button("Vamos trabalhar juntos", url="#contato", bg=ACCENT2, color=TEXT, radius=35, size=18)
content.append(section([eyebrow("{01} — Projetos em destaque", color=MUTE_W),
                        proj_heading, proj_btn], bg=DARK, pad_y=120, gap=30,
                       max_w=1320, align="flex-start"))
content.append(container([proj_grid], {
    "content_width":"full","flex_direction":"row","flex_justify_content":"center",
    "background_background":"classic","background_color":DARK,
    "padding": pxg(0,20,120,20),
}, inner=False))

# --- FERRAMENTAS ---
skills_head = heading("Minha caixa criativa", tag="h2", color=TEXT, size=90, weight=400, lh=em(1.1), ls=-3)
skills_grid = container([
    skill_card("Figma","Onde o conceito ganha forma. Da identidade visual ao design de páginas e criativos.",90),
    skill_card("WordPress / Elementor","Para projetos que exigem flexibilidade e escalabilidade em sites institucionais.",70),
    skill_card("Framer","Do design à web sem código. Desenvolvimento de sites e landing pages responsivos.",60),
    skill_card("Adobe Photoshop","Refinamento e finalização de criativos e elementos visuais.",60),
], {"content_width":"boxed","flex_direction":"column",
    "flex_gap":{"unit":"px","size":24,"column":"24","row":"24"},
    "width":{"unit":"%","size":100,"sizes":[]},"max_width":fs(600)})
skills_left = container([eyebrow("{02} — Ferramentas e Habilidades"), skills_head],
    {"flex_direction":"column","flex_gap":{"unit":"px","size":24,"column":"24","row":"24"},
     "_flex_grow":1,"width":{"unit":"%","size":100,"sizes":[]}})
skills_row = container([skills_left, skills_grid], {
    "content_width":"boxed","flex_direction":"row",
    "flex_gap":{"unit":"px","size":50,"column":"50","row":"50"},
    "flex_align_items":"flex-start",
    "width":{"unit":"%","size":100,"sizes":[]},"max_width":fs(1320)})
content.append(container([skills_row], {
    "content_width":"full","flex_direction":"row","flex_justify_content":"center",
    "background_background":"classic","background_color":LIGHT,
    "padding": pxg(120,20,120,20),
}, inner=False))

# --- PROCESSO ---
steps = container([
    process_step("01","Descoberta","Primeiro contato",[
        ("Entendimento:","Alinhamos expectativas e objetivos do projeto."),
        ("Canal do Projeto:","Grupo de WhatsApp para informações e suporte 24/7."),
        ("Definição estratégica:","Planejamento inicial e visão geral do projeto.")]),
    process_step("02","Planejamento","Briefing e estruturação",[
        ("Assinatura do contrato:","Formalizamos tudo para segurança e transparência."),
        ("Envio do Briefing:","Coletamos todas as informações essenciais para o projeto."),
        ("Direcionamento visual:","Definição de referências e identidade do projeto.")]),
    process_step("03","Desenvolvimento","Criação e ajustes",[
        ("Execução do design:","Desenvolvimento do projeto com base no briefing aprovado."),
        ("Apresentação e revisões:","Feedback para aprovação ou ajustes e refinamentos."),
        ("Programação da página:","Implementação no Elementor ou Framer.")]),
    process_step("04","Entrega","Projeto finalizado e pronto para uso",[
        ("Entrega da página:","O site ou landing page finalizado, publicado e testado."),
        ("Identidade visual:","Logotipo, paleta de cores e elementos visuais organizados."),
        ("Projeto de lançamento:","Criativos, materiais gráficos e todas as peças necessárias.")]),
], {"flex_direction":"column","width":{"unit":"%","size":100,"sizes":[]}})
stats_row = container([
    stat_card("Experts","Grandes players do mercado", bg=WHITE, color=TEXT, border="#E0E0E0"),
    stat_card("+5","Anos de experiência", bg="#1A1A1A", color=WHITE, border="#313131"),
    stat_card("+250","Lançamentos realizados", bg=ACCENT2, color=TEXT, border="#00000000"),
], {"flex_direction":"row","flex_wrap":"wrap",
    "flex_gap":{"unit":"px","size":24,"column":"24","row":"24"},
    "width":{"unit":"%","size":100,"sizes":[]}})
content.append(section([
    eyebrow("{03} — Processo", color=MUTE_W),
    heading("Como funciona:", tag="h2", color=WHITE, size=90, weight=400, lh=em(1.1), ls=-3),
    text("<p>Criar algo único exige um processo estruturado, mas sem burocracia. Meu objetivo é tornar tudo claro, colaborativo e eficiente, garantindo que cada detalhe seja alinhado do início ao fim.</p>",
         color=MUTE_W, size=18, weight=500, lh=em(1.3), extra={"max_width":fs(529)}),
    steps, stats_row,
], bg=DARK, pad_y=120, gap=60, max_w=1320, align="flex-start"))

# --- DEPOIMENTOS ---
rev_grid = container([
    review_card("Trabalhei com o Thiago no meu último lançamento (6 em 1). Precisamos substituir às pressas outro designer e ele atendeu todas as demandas, fez reuniões de alinhamento e construiu a campanha. Foi bastante parceiro!","Gabi Pazos","@gabipazos"),
    review_card("Um designer completo! Extremamente criativo, responsável e solícito. Procurei muito e não podia ter feito escolha melhor. Recomendo de olhos fechados.","Bruno Damásio","@psicometriaonline"),
    review_card("Thiago é sinônimo de entrega surreal, simplesmente impecável. Profissional extremamente competente, já fechei inúmeros trabalhos com ele. Recomendo muito.","Stella Sadério","@stellasaderio"),
], {"content_width":"boxed","flex_direction":"row","flex_wrap":"wrap",
    "flex_gap":{"unit":"px","size":24,"column":"24","row":"24"},
    "flex_align_items":"stretch",
    "width":{"unit":"%","size":100,"sizes":[]},"max_width":fs(1320)})
content.append(section([
    eyebrow("{04} — Depoimentos", color=MUTE_W),
    heading("Não acredite apenas na minha palavra", tag="h2", color=WHITE, size=56, weight=400, lh=em(1.1), ls=-2, align="center"),
    rev_grid,
], bg=DARK, pad_y=100, gap=40, max_w=1320, align="center"))

# --- FAQ (accordion) ---
faqs = [
    ("01/ Qual é o prazo médio para entrega de um projeto?",
     "O prazo depende do projeto. Identidades visuais podem levar entre 7 e 14 dias, enquanto websites e landing pages variam entre 2 e 7 dias. No primeiro contato, definimos um cronograma claro."),
    ("02/ Como funciona o pagamento?",
     "O pagamento pode ser feito via Pix ou transferência, à vista ou 50% na assinatura do contrato e 50% na entrega. O projeto é iniciado após o pagamento e a assinatura do contrato."),
    ("03/ Entrega sites em WordPress, Elementor ou Framer?",
     "Sim! Desenvolvo websites e landing pages no Framer e no Elementor, escolhendo a melhor ferramenta conforme a necessidade do projeto."),
    ("04/ Quantas rodadas de revisão estão incluídas?",
     "O número de revisões varia conforme o serviço, mas com um briefing bem respondido são necessárias poucas rodadas. Garanto que o projeto fique 100% alinhado às suas expectativas."),
    ("05/ Como funciona o suporte após a entrega?",
     "Ofereço 7 dias de suporte gratuito para ajustes técnicos simples. Para manutenção contínua, podemos discutir um plano de suporte mensal."),
    ("06/ Trabalha apenas como freelancer ou também em contratos mensais?",
     "Atuo principalmente como freelancer, mas para clientes que precisam de design recorrente podemos estruturar um contrato mensal com entregas contínuas e suporte dedicado."),
]
accordion = widget("accordion", {
    "tabs": [{"_id": wid(), "tab_title": q, "tab_content": f"<p>{a}</p>"} for q,a in faqs],
    "title_color": TEXT, "tab_active_color": TEXT, "content_color": MUTE_D,
})
accordion["settings"].update(typ("title_typography", size=20, weight=600, ls=-1))
content.append(section([
    eyebrow("{05} — FAQ"),
    heading("Tem dúvidas?", tag="h2", color=TEXT, size=90, weight=400, lh=em(1.1), ls=-3),
    accordion,
], bg=WHITE, pad_y=120, gap=40, max_w=1100, align="flex-start"))

# --- CONTATO ---
contact_grid = container([
    button("Instagram", url="https://www.instagram.com/thiago.medeirosf", bg=WHITE, color=TEXT, radius=14, size=18,
           extra={"_flex_grow":1,"_element_width":"initial","align":"center"}),
    button("Behance", url="https://www.behance.net/thiago_medeiros", bg=WHITE, color=TEXT, radius=14, size=18,
           extra={"_flex_grow":1,"_element_width":"initial","align":"center"}),
    button("Entre em contato", url="#contato", bg=ACCENT2, color=TEXT, radius=14, size=18,
           extra={"_flex_grow":1,"_element_width":"initial","align":"center"}),
], {"content_width":"boxed","flex_direction":"row","flex_wrap":"wrap",
    "flex_gap":{"unit":"px","size":18,"column":"18","row":"18"},
    "width":{"unit":"%","size":100,"sizes":[]},"max_width":fs(1320)})
content.append(section([
    eyebrow("{06} — Contato"),
    heading("Estou em toda internet", tag="h2", color=TEXT, size=90, weight=400, lh=em(1.1), ls=-3),
    contact_grid,
], bg=LIGHT, pad_y=120, gap=40, max_w=1320, align="flex-start"))

# --- FOOTER (CTA) ---
footer_head = heading(
    'Vamos criar algo <span style="color:%s">extraordinário</span> juntos<span style="color:%s">.</span>' % (ACCENT, ACCENT2),
    tag="h2", color=WHITE, size=90, weight=400, lh=em(1.0), ls=-4)
footer_email = text(
    '<p><a href="mailto:contato@thiagodesigner.com" style="color:#fff">contato<span style="color:%s">@</span>thiagodesigner.com</a></p>' % ACCENT2,
    color=WHITE, size=36, weight=600)
footer_email["settings"].update(typ("typography", size=36, weight=600, ls=-1, lh=em(1)))
footer_btn = button("Me chame no WhatsApp", url="https://wa.me/5528999072252", bg=ACCENT2, color=TEXT, radius=35, size=18)
footer_copy = text("<p>Medeiros Designer | © Copyright 2025. CNPJ: 51.083.140/0001-01</p>",
                   color=MUTE_W, size=14, weight=600)
content.append(section([
    footer_head,
    text("<p><strong>Vamos fazer isso acontecer.</strong></p>", color=MUTE_W, size=22, weight=600, lh=em(1.3)),
    footer_email, footer_btn,
    divider("#FFFFFF1A"),
    footer_copy,
], bg=DARK, pad_y=120, gap=30, max_w=1320, align="flex-start"))

# =====================================================================
doc = {
    "content": content,
    "page_settings": {
        "background_background": "classic",
        "background_color": LIGHT,
    },
    "version": "0.4",
    "title": "Thiago Medeiros | Web Designer",
    "type": "page",
}

with open("thiago-medeiros-elementor.json", "w", encoding="utf-8") as f:
    json.dump(doc, f, ensure_ascii=False, indent=1)

print("OK - secoes:", len(content))
