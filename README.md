<p align="center">
  <img src="https://raw.githubusercontent.com/DevTokyoVx/nazuna/main/dados/midias/menu.jpg" width="200" style="border-radius: 50%;" />
</p>

<h1 align="center">nazuna Bot</h1>

<p align="center">
  <img src="https://img.shields.io/badge/STATUS-ATIVO-success?style=for-the-badge" alt="Status: Ativo" />
  <img src="https://img.shields.io/github/stars/DevTokyoVx/nazuna?style=for-the-badge&color=yellow&label=Estrelas" alt="Estrelas" />
  <img src="https://img.shields.io/github/forks/DevTokyoVx/nazuna?style=for-the-badge&color=blue&label=Forks" alt="Forks" />
</p>

<p align="center"><i>Projeto em desenvolvimento contínuo e ativo.</i></p>

---

## 📱 Instalação no Termux

Requisitos:

- Android com suporte ao Termux
- Node.js 20.9 ou superior
- Conexão com a internet
- WhatsApp ativo para conectar o bot

Atualize o Termux e instale as dependências básicas:

```bash
pkg update && pkg upgrade -y
pkg install git nodejs ffmpeg python clang make -y
```

Clone o repositório e entre na pasta do projeto:

```bash
git clone https://github.com/endersonevemy4-lab/nazuna.git
cd nazuna
```

Instale as dependências do projeto:

```bash
npm install --force
# Alternativa completa, usada pelo instalador do bot:
npm run config:install
```

A dependência `whaileys` declara `sharp@^0.30.5` como peer opcional, mas o bot usa diretamente o `sharp` 0.35.6. O `--force` mantém essa dependência moderna e instala também `@img/sharp-wasm32` para ambientes sem binários nativos, como o Termux; nas demais plataformas, o `sharp` continua usando os binários nativos disponíveis.

Configure o nome do bot, o número do dono, o prefixo e a API:

```bash
npm run config
```

Durante a configuração, use apenas números no campo do dono, como `5592999999999`.

Para habilitar o comando `/gemma`, crie `dados/.env` (o arquivo é ignorado pelo Git) e adicione sua chave da API Google Gemini:

```env
GEMINI_API_KEY=sua_chave_da_api
```

O `/gemma` usa o modelo `gemma-4-31b-it`, permite uma consulta por usuário a cada 10 segundos e limita cada resposta a 1.024 tokens. A cota do Google também pode limitar as solicitações; o bot informa quando isso acontecer.

Inicie o bot:

```bash
npm start
```

Na primeira execução, escolha `1` para conectar por QR Code ou `2` para usar o código de pareamento. Escaneie o QR Code no WhatsApp em **Dispositivos conectados**.

O Termux pode solicitar a configuração de inicialização automática. Essa opção é opcional.

Para atualizar uma instalação já existente:

```bash
cd nazuna
git pull
npm run config:install
npm start
```

Se o Git pedir credenciais, verifique se o repositório foi clonado com a URL HTTPS acima.

---

## ⛩️ Comandos do menu otaku

Os comandos `anime`, `buscaranime`, `topanimes`, `personagem` e `animenews` consultam a API GraphQL da [AniList](https://graphql.anilist.co). As buscas excluem animes marcados como conteúdo adulto. Se a API limitar temporariamente as requisições, o bot informa quando tentar novamente.

---

## 📢 Continuidade do Projeto

Este projeto foi **oficialmente descontinuado pelo criador original (hiudy)**.

No entanto, o desenvolvimento não parou. O projeto foi assumido pelo dev **Tokyo**, que agora detém o controle e os direitos sobre o código, dando continuidade à Nazuna Bot.

Atualmente, o bot segue em **desenvolvimento ativo**, recebendo atualizações, melhorias e correções, além de permanecer **open source para toda a comunidade**.

<p align="center">
  <a href="https://github.com/DevTokyoVx/nazuna">
    <img src="https://img.shields.io/badge/Projeto%20Atual-Tokyo%20Dev-181717?style=for-the-badge&logo=github" />
  </a>
</p>

> A Nazuna continua viva 🚀 — agora com uma nova fase, novos updates e foco na comunidade.

---

## 📊 O Legado em Números

<p align="center">Tudo que construímos juntos ao longo dessa jornada.</p>

<div align="center">

| Métrica | Valor |
|---------|-------|
| ⭐ Estrelas | ![Stars](https://img.shields.io/github/stars/DevTokyoVx/nazuna?style=flat-square&color=yellow) |
| 🍴 Forks | ![Forks](https://img.shields.io/github/forks/DevTokyoVx/nazuna?style=flat-square&color=blue) |
| 📝 Commits | ![Commits](https://img.shields.io/github/commit-activity/t/DevTokyoVx/nazuna?style=flat-square&color=purple) |
| 💾 Tamanho do Repo | ![Size](https://img.shields.io/github/repo-size/DevTokyoVx/nazuna?style=flat-square&color=orange) |
| 🐞 Issues Resolvidas | ![Closed Issues](https://img.shields.io/github/issues-closed/DevTokyoVx/nazuna?style=flat-square&color=red) |
| 🔄 Pull Requests | ![PRs](https://img.shields.io/github/issues-pr-closed/DevTokyoVx/nazuna?style=flat-square&color=brightgreen) |
| 🌐 Linguagem Principal | ![Language](https://img.shields.io/github/languages/top/DevTokyoVx/nazuna?style=flat-square&color=teal) |
| 🕒 Primeiro Commit | ![Created](https://img.shields.io/github/created-at/DevTokyoVx/nazuna?style=flat-square&color=lightgrey) |

</div>

<p align="center">
  <img src="https://count.getloli.com/@nazuninha-bot?name=nazuninha-bot&theme=booru-lewd&padding=8&offset=0&align=top&scale=2&pixelated=1&darkmode=1" alt="Visitas" />
  <br/>
  <sub>Total de visitas ao repositório</sub>
</p>

---

## 👥 Contribuidores

<p align="center">Essas são as pessoas que ajudaram na construção da Nazuna no passado.</p>

<p align="center">
  <a href="https://github.com/DevTokyoVx/nazuna/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=DevTokyoVx/nazuna&columns=10&anon=1" />
  </a>
</p>

---

## 💖 Agradecimento à Comunidade

<p align="center">
  <img src="https://img.shields.io/badge/OBRIGADO-❤️-ff69b4?style=for-the-badge" />
</p>

A Nazuna teve início com o **Hiudy**, que criou a base do projeto e reuniu uma comunidade incrível ao redor dele.

Atualmente, o projeto segue sob responsabilidade do **Tokyo**, que assumiu o controle e continua o desenvolvimento de forma independente, trazendo melhorias, correções e novas funcionalidades, mantendo tudo open source para a comunidade.

Aos antigos contribuidores: fica o reconhecimento por tudo que ajudaram a construir até aqui.

E para quem acompanha essa nova fase: **muito obrigado** por continuar apoiando o projeto. 🚀

<p align="center">
  <sub>Projeto original por <a href="https://github.com/hiudyy">Hiudy</a> • Atualmente mantido por Tokyo</sub>
</p>