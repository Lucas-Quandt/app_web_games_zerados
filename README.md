# 🎮 Meus Jogos Zerados

Aplicação web pessoal para catalogar, visualizar em 3D e acompanhar todos os jogos **zerados**, **rezerados**, **platinados** e **infinitos** — sincronizada 100% na nuvem com **Supabase**, turbinada com **Gemini IA** e publicada online na **Vercel**.

[![Online na Vercel](https://img.shields.io/badge/Online-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://meus-jogos-zerados.vercel.app)
![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=000)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth%20%7C%20Postgres%20%7C%20Storage-3ECF8E?style=for-the-badge&logo=supabase&logoColor=000)
![Gemini API](https://img.shields.io/badge/Google-Gemini_IA-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-Build_&_Dev-FBF0DF?style=for-the-badge&logo=bun&logoColor=000)

🔗 **Acesse online:** https://meus-jogos-zerados.vercel.app

---

## ✨ Principais funcionalidades

### 🕹️ Coleção completa em 4 seções
- **Zerados**, **Rezerados** (com contagem de vezes zeradas), **Platinados** (com total de platinas) e **Infinitos**.
- Busca instantânea por título, plataforma, gênero ou desenvolvedora, com ordenação por data, nota, horas jogadas ou ordem alfabética.
- Registro completo de **data de zeramento**, **horas de jogo** (aceita formatos flexíveis como `23:08:14`, `23h08`, `230814` ou `23,5`), **nota de 1 a 5 estrelas**, **plataforma**, **gênero**, **desenvolvedora** e **data de lançamento**.

### 📦 Caixinhas 3D interativas por plataforma
- **26 formatos físicos fiéis** aos consoles originais: PS1 (jewel case), PS2, PS3, PS4, PS5, Xbox Clássico, Xbox 360, Xbox One/Series, NES, SNES, Nintendo 64, GameCube, Wii, Wii U, Nintendo Switch, Game Boy, GBA, DS, 3DS, Master System, Mega Drive, Saturn, Dreamcast, Atari 2600, PC (caixa grande) e Celular.
- A caixinha gira automaticamente ao abrir a ficha e pode ser arrastada com o mouse ou dedo com inércia física, mostrando **capa frontal**, **lombada com título** e **contracapa real** (ou contracapa estilizada gerada automaticamente).

### 🤖 Inteligência Artificial integrada (Gemini IA)
- **Identificação inteligente por título + ano + plataforma:** diferencia versões e remakes com o mesmo nome (ex.: *God of War* 2005 de PS2 vs 2018 de PS4; *Resident Evil 2* 1998 vs 2019).
- **Busca automática de capas, contracapas e artes de fundo:** cruza **Libretro Thumbnails**, **Steam**, **Wikipedia** e catálogo curado, salvando as imagens escolhidas no **Supabase Storage** privado.
- **Bonequinhos e elementos 3D em WebGL puro (cel-shading low-poly):**
  - Motor WebGL próprio em `client/src/mascot3d.ts` (leve para celular, sem bibliotecas 3D pesadas), com bonequinhos animados e 18 moldes de elementos icônicos (emblema octogonal, Pokébola, fogueira com espada, Triforce, coração, escudo, cristal, poção, baú, nave, etc.) + peças geométricas livres.
  - **Personalização completa:** digite o que quiser gerar, **busque fotos reais na internet** (Fandom Wikis, Wikipedia, Wikimedia Commons e Openverse), **envie uma foto do PC/celular** ou **cole um link (URL)**.
  - **Extrusão 3D real a partir de fotos:** remove fundos sólidos automaticamente e transforma logos, itens ou personagens em uma peça 3D com volume girando no canto do card (ou no modo estilizado pela IA).
- **Música tema automática:** a Gemini IA localiza a trilha sonora oficial do jogo e o player reproduz o áudio em segundo plano em loop com *fade-in* suave e botão de mudo (sem exibir vídeo no card).

### 📊 Dashboard de estatísticas
- Cards de resumo com **capinha clicável** para **Último jogo zerado**, **Último platinado** e **Jogo mais rezerado**.
- Ranking de **Gêneros mais jogados** com **ícones temáticos** para cada gênero (caveirinha para Terror, quebra-cabeça para Puzzle, escudo para RPG, cristal para J-RPG, mira para FPS, bandeira quadriculada para Corrida, luva de boxe para Luta, bússola para Aventura, engrenagem para Gerenciamento, espadas para Ação/Aventura, bola para Esportes).
- Ranking de **Mais horas pra zerar** e cards de **Jogo com mais/menos horas**.
- Gráfico **Por plataforma** com **mini-ilustração SVG de cada console/dispositivo** (PS1, PS2, PS3, PS4, PS5, PC, Xbox, Switch, GBA, SNES, N64, Celular, etc.) e **Por ano de zeramento**.

### 🔒 100% na nuvem e seguro
- **Supabase Auth:** acesso protegido por login com e-mail e senha, cadastro de conta e recuperação de senha.
- **PostgreSQL com Row Level Security (RLS):** cada usuário lê e edita apenas os próprios jogos (`(select auth.uid()) = user_id`).
- **Storage privado (`game-art`):** capas e artes salvas em bucket privado com políticas por pasta do usuário e URLs assinadas.
- **Segredos protegidos:** a `GEMINI_API_KEY` fica apenas nos Secrets da Edge Function no Supabase — nunca exposta no código do navegador.

---

## 📸 Capturas de tela

### Dashboard e estatísticas
| Visão geral, cards e rankings | Destaques, plataformas e anos |
| :---: | :---: |
| ![Dashboard - Visão Geral](docs/screenshots/dashboard-visao-geral.png) | ![Dashboard - Estatísticas e Plataformas](docs/screenshots/dashboard-estatisticas.png) |

### Ficha 3D interativa e criação com Gemini IA
| Caixinha 3D giratória + Bonequinho 3D WebGL | Personalização 3D com Gemini IA (texto, foto ou link) |
| :---: | :---: |
| ![Ficha 3D do jogo](docs/screenshots/card-3d-jogo.png) | ![Formulário Gemini IA 3D](docs/screenshots/ia-modelo-3d.png) |

---

## 🏗️ Arquitetura

```mermaid
flowchart LR
  User["Navegador (PC / Celular)"] --> Vercel["Vercel (SPA React + Tailwind + WebGL)"]
  Vercel --> Auth["Supabase Auth"]
  Vercel --> DB["Supabase Postgres (public.games + RLS)"]
  Vercel --> Storage["Supabase Storage (bucket privado game-art)"]
  Vercel --> Edge["Supabase Edge Function (game-art-search)"]
  Edge --> Gemini["Google Gemini API"]
  Edge --> Sources["Libretro · Steam · Wikipedia · Fandom · Wikimedia · YouTube"]
```

---

## 📁 Estrutura do projeto

| Caminho | Descrição |
| --- | --- |
| `client/src/App.tsx` | Interface principal (prateleiras, ficha com caixinha 3D, player de música tema, formulário com busca IA e Dashboard) |
| `client/src/mascot3d.ts` | Motor WebGL puro cel-shading low-poly + extrusão 3D de fotos recortadas + modelos de personagens e elementos icônicos |
| `client/src/dashboardVisuals.tsx` | Ícones temáticos dos gêneros e mini-ilustrações SVG das plataformas/consoles |
| `client/src/supabase.ts` | Inicialização do cliente Supabase com variáveis injetadas no build |
| `client/src/supabaseApi.ts` | Camada de dados online (CRUD de jogos, upload no Storage privado e chamadas à Edge Function `game-art-search`) |
| `client/src/AuthGate.tsx` | Tela de login, criação de conta e recuperação de senha via Supabase Auth |
| `client/src/artClient.ts` | Busca complementar de arte no cliente, preparação de imagens e recorte automático de fundo para 3D |
| `local/build.ts` | Script de build com Bun (`client/src/main.tsx` + Tailwind → `dist/`) |
| `local/server.ts` | Servidor estático local para desenvolvimento em `http://localhost:5173` |
| `scripts/migrate-local-to-supabase.ts` | Script opcional para migrar dados antigos do SQLite local para o Supabase |
| `vercel.json` | Configuração de build com Bun e rewrites de SPA na Vercel |

---

## 🚀 Como rodar localmente

### Pré-requisitos
- [Bun](https://bun.sh) instalado (`v1.4+`)
- Um projeto no [Supabase](https://supabase.com) com a tabela `public.games`, o bucket privado `game-art` e a Edge Function `game-art-search` (com o segredo `GEMINI_API_KEY` configurado)

### Passo a passo

1. **Instale as dependências:**
   ```bash
   bun install
   ```

2. **Configure as variáveis de ambiente locais:**
   Copie `.env.example` para `.env.local` e preencha com os dados públicos do seu projeto Supabase:
   ```env
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

3. **Execute em modo de desenvolvimento:**
   ```bash
   bun run dev
   ```
   Abra **http://localhost:5173** no navegador.

### Scripts úteis
- `bun run dev` — gera o build em `dist/` e sobe o servidor local na porta `5173`
- `bun run build` — empacota a aplicação pronta para produção em `dist/`
- `bun run typecheck` — valida todos os tipos TypeScript do cliente
- `vercel --prod` — publica a versão atualizada diretamente em produção na Vercel

---

Desenvolvido por **Lucas Quandt** 🎮
