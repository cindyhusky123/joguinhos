# Fortune Tiger (PG Soft) — engenharia reversa do demo

Alvo: `https://demofortunetiger.com/#demo` (data da análise: 2026-12-12).
Método: captura de rede e instrumentação com Chromium headless, leitura das telas "Paytable" e "Game Rules"
do próprio jogo e leitura dos arquivos estáticos. Nenhum asset ou código do jogo foi copiado para este repositório.

## 1. Arquitetura (verificado)

```
demofortunetiger.com          página WordPress (wp-rocket) com um <iframe>
 └─ public.pg-demo.com/demo/?gi=126&lang=en        shell Vue/Vite; gi=126 = Fortune Tiger
     └─ POST public-api.pg-demo.com/web-api/operator-proxy/v2/Game/GetTrialLaunchURLHTML
         └─ devolve um launcher HTML ofuscado ("game-launcher BY PG SOFT")
             └─ carrega m.<cdn>/126/index.html  (Cocos Creator, engine 3.3.0-rc.4; jogo 7.5.0)
```

- Os hosts de API e de CDN **mudam por sessão** (ex.: `api.f26xzzc7c.com`, `api.8jkxzybcq.com`,
  `m.eajzzxhro.com`); o launcher faz `healthcheck` e escolhe um. As URLs dos assets levam `?sign=` (assinatura com expiração).
- O jogo é um build **Cocos Creator** (cenas/prefabs em `.json` serializados, esqueletos Spine, `.ogg`), com o
  código principal (`main/index.js`, ~2 MB) ofuscado por tabela de strings.

### Fluxo de rede de uma sessão

| # | Chamada | Para que serve |
|---|---------|----------------|
| 1 | `POST …/Game/GetTrialLaunchURLHTML` (`gi`, `lang`) | launcher + token de sessão do demo (`ot`) |
| 2 | `POST …/web-api/auth/session/v2/verifySession` | troca `otk` por token de jogo (`tk`) e JWT (`trd.at`, 1800 s); devolve `geu`=`game-api/fortune-tiger/` |
| 3 | `POST …/web-api/game-proxy/v2/GameName/Get`, `Resources/GetByResourcesTypeIds` | textos/recursos |
| 4 | `POST …/game-api/fortune-tiger/v4/GameInfo/Get` | configuração do jogo (**binário**) |
| 5 | `POST …/web-api/game-proxy/v2/GameWallet/Get` | saldo: `cb`=100000.00 (demo), moeda `PGC` |
| 6 | `POST …/game-api/fortune-tiger/v4/Spin` | cada giro (**binário**, corpo 64–82 B, resposta 213–356 B) |
| 7 | `POST …/web-api/game-proxy/v2/GameRule/Get` | RTP: `{"rtp":{"Default":{"min":96.75,"max":96.75}}}` |

`GameInfo/Get` e `Spin` trafegam como `ArrayBuffer` (`Uint8Array` na ida) e **não** passam por `JSON.parse` nem
`TextDecoder` no thread principal, o que indica um formato binário próprio, possivelmente cifrado, com chave ligada à sessão.
**Não consegui decodificar esse protocolo** (ver §4).

## 2. Regras do jogo (verificado nas telas do jogo)

- 3 rolos × 3 linhas, **5 linhas de pagamento fixas**, nível de aposta 1–10, tamanho de aposta 0,03–0,90.
- Linha paga se os símbolos forem iguais em sequência **a partir do rolo mais à esquerda** (com 3 rolos, os 3 casam).
- Só o maior prêmio por linha é pago; vitórias em linhas diferentes **somam**.
- Prêmio da linha = valor da tabela × tamanho × nível. Aposta total por giro = tamanho × nível × 5
  (o demo abre com 3,00 por giro; depois de um giro sem prêmio o saldo foi de 100.000 para 99.997).
- **Wild** substitui todos os símbolos.
- **Tabela de pagamentos** (multiplicador sobre tamanho×nível): Wild 250 · Lingote 100 · Jade 25 · Bolsa 10 ·
  Envelope vermelho 8 · Fogos 5 · Tangerina 3.
- **Respins "Fortune Tiger Feature"**, acionados aleatoriamente durante o giro: sorteia-se um símbolo (exceto Wild),
  e os rolos passam a conter só esse símbolo, Wild ou vazio. Se, ao parar, aparecer 1+ símbolo adicional (o sorteado ou
  Wild), todos os rolos giram de novo mantendo os símbolos já fixados. Sem símbolo adicional, o recurso termina e os prêmios são pagos.
  (A frase de gatilho aparece parcialmente cortada na tela; o texto acima é o que está legível.)
- **×10**: se todos os símbolos dos rolos participam de uma vitória, o prêmio é multiplicado por 10.
- Prêmio máximo anunciado: **2500× a aposta total**. Conferência: 9 Wilds = 5 linhas × 250 × 10 = 12.500 × (tamanho×nível)
  = 2500 × (5 × tamanho × nível). Isso confirma a semântica acima.
- Linhas (numeração do jogo, 0 = topo): 1 = [1,1,1] meio, 2 = [0,0,0] topo, 3 = [2,2,2] base, 4 = [0,1,2], 5 = [2,1,0].
  Inferidas dos números ao lado dos rolos (4 e 5 saem de cantos opostos); não vi as linhas desenhadas uma a uma.
- RTP anunciado: **96,75%** (mín = máx).

`evaluator.mjs` implementa só essa parte determinística; `node evaluator.test.mjs` roda os testes (incluindo o teto de 2500×).

## 3. Controles e telas (da tela "Rules")

Giro, parada, auto-giro com contagem, `−`/`+` na aposta, "Bet Amount" (tamanho, nível, aposta máxima), turbo,
tecla Espaço para pular a animação, menu de perfil (carteira, som, tabela, regras, histórico, sair).

## 4. O que NÃO foi possível e por quê

1. **Resultado de cada giro / faixas dos rolos / RNG / probabilidade do recurso.** Em jogos de cassino essa lógica roda no servidor;
   o cliente só recebe o resultado e anima. Mesmo conhecendo o protocolo, o cliente não contém a matemática, então **não dá para
   prever nem reconstruir o RNG, e esse "sem erros" não é alcançável**. Reproduzir a matemática exata exigiria dados do servidor ou uma
   amostra estatística enorme (e ainda seria só uma estimativa).
2. **Protocolo binário de `Spin`/`GameInfo`.** Corpos cifrados/ofuscados; o código do cliente está ofuscado e a decodificação
   não aparece nos hooks do thread principal. Está pendente e pode ser feito com mais tempo (instrumentar Workers, localizar a rotina de
   cifra a partir da tabela de strings do `main/index.js`).
3. **Linhas de pagamento** e a **frase de gatilho** do recurso estão como descrito em §2, inferidas da interface.

## 5. Se o objetivo for recriar o jogo

Dá para implementar do zero um jogo com as mesmas regras (§2) usando o avaliador, com RNG e faixas próprios, e arte/som próprios.
Os assets e o código originais são propriedade da PG Soft e não devem ser copiados.
