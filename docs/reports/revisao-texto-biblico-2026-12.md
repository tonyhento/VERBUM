# Revisão do texto bíblico — dezembro de 2026 (D-068)

Varredura de todos os 66 livros, 1.189 capítulos e 31.102 versículos da Bíblia Livre (BLIVRE, 2018) usada no app, feita em 12/12/2026 depois do caso de Judas 1:11 ("por interesse por interesse").

**Como foi feita:** busca automática de palavras e expressões repetidas em sequência, de palavras fora de um dicionário de português (com nomes próprios e formas arcaicas válidas descartados à mão), de acento trocado ("á", "dá"), de pontuação dupla e de espaços errados junto aos colchetes editoriais. Cada ocorrência foi lida no contexto; só entrou o que é erro claro.

**Onde ficam:** `app/scripts/data/errata-verbum-2026-12.json`. O `npm run build:bible` aplica cada correção ao texto do protótipo (que não é editado), exige que o trecho "antes" exista uma única vez no versículo e grava tudo na tabela `text_changes` do banco.

**Total:** 93 correções em 91 versículos.

**O que não entrou (e por quê):** repetições corretas do português ("deu-a a Abrão", "se se levantar", "cada um um cordeiro", "milhares de milhares", "uma oferta da oferta"); formas arcaicas válidas ("el rei", "sábanas", "tormentam-se", "encendido"); nomes próprios e gentílicos. Erros de palavra existente no lugar errado (como "a pondo de" por "a ponto de") nem sempre aparecem numa busca automática; a varredura pegou os que fogem do dicionário ou do padrão, não todos.

## Palavra repetida (8)

| Referência | Antes | Depois |
| --- | --- | --- |
| JUD.1.11 | por interesse por [interesse de] lucro | por [interesse de] lucro |
| JDG.6.34 | tocou a a trombeta | tocou a trombeta |
| JOB.2.1 | e e Satanás | e Satanás |
| ISA.8.5 | continuou a a falar | continuou a falar |
| ISA.53.12 | e e com os poderosos | e com os poderosos |
| EZK.8.4 | que a a glória | que a glória |
| EPH.5.13 | o que se se torna | o que se torna |
| REV.21.1 | e e [já] não havia | e [já] não havia |

## Ortografia (48)

| Referência | Antes | Depois |
| --- | --- | --- |
| GEN.3.20 | viventess | viventes |
| MAT.7.17 | a arvore má | a árvore má |
| JER.47.3 | caruagens | carruagens |
| REV.6.5 | terceiro celo | terceiro selo |
| REV.2.24 | dourina | doutrina |
| JOB.15.30 | desparecerá | desaparecerá |
| EZK.35.13 | engradecestes | engrandecestes |
| 1CH.5.20 | enregues | entregues |
| GEN.49.8 | esterá | estará |
| NEH.11.20 | estevem | estavam |
| JOB.17.1 | etá | está |
| DAN.11.38 | horará | honrará |
| ACT.7.50 | minhão mão | minha mão |
| HOS.1.2 | munto | muito |
| 2CH.6.20 | oigas | ouças |
| 1CH.24.15 | décima outiva | décima oitava |
| JER.23.33 | peguntar | perguntar |
| 2SA.11.3 | preguntar | perguntar |
| DEU.13.14 | preguntarás | perguntarás |
| HEB.13.3 | prisoneiros | prisioneiros |
| ISA.66.3 | proco | porco |
| JER.36.10 | pático | pátio |
| PRO.16.22 | para queles | para aqueles |
| HEB.12.5 | reprendido | repreendido |
| MRK.9.3 | resplandescentes | resplandecentes |
| EXO.34.30 | resplandescente | resplandecente |
| REV.6.15 | rigos | ricos |
| 1SA.23.13 | sairam | saíram |
| PSA.34.18 | sava | salva |
| MAT.18.33 | sevo | servo |
| JOB.20.16 | subará | sugará |
| ACT.16.29 | termendo | tremendo |
| ACT.10.31 | tura oração | tua oração |
| EZK.17.23 | se tronará | se tornará |
| LEV.22.22 | impingens | impigens |
| JOB.34.25 | trastorna | transtorna |
| EXO.23.2 | litigio | litígio |
| LEV.13.38 | tiver machas, machas brancas | tiver manchas, manchas brancas |
| LEV.13.39 | parecerem machas | parecerem manchas |
| HEB.12.17 | benção | bênção |
| 1KI.22.11 | aos siros | aos sírios |
| GEN.26.29 | tocamos, y como | tocamos, e como |
| PSA.119.71 | bom pra mim | bom para mim |
| JER.6.11 | cheio dá fúria | cheio da fúria |
| EXO.21.12 | ferir á alguém | ferir a alguém |
| RUT.2.8 | disse á Rute | disse a Rute |
| REV.10.4 | a pondo de | a ponto de |
| AMO.9.3 | mandia | mandaria |

## Pontuação e espaçamento (31)

| Referência | Antes | Depois |
| --- | --- | --- |
| EZK.46.3 | luas novas,. | luas novas. |
| MRK.11.8 | caminho.. | caminho. |
| GEN.22.7 | Meu pai. e ele | Meu pai. E ele |
| NUM.19.18 | hissopo. e o molhará | hissopo, e o molhará |
| 2CH.20.15 | rei Josafá. o SENHOR | rei Josafá. O SENHOR |
| JHN.8.57 | pois. os Judeus | pois, os Judeus |
| JOB.38.4 | Declara- [me] | Declara-[me] |
| JHN.13.4 | envolveu- [a] | envolveu-[a] |
| JHN.14.27 | dá- [la] | dá-[la] |
| ACT.5.10 | levando- [a] | levando-[a] |
| ECC.8.17 | compreendê [-la] | compreendê[-la] |
| ISA.42.21 | fazê [-la] | fazê[-la] |
| JER.6.11 | retê [-la] | retê[-la] |
| MAT.21.7 | fizeram [-no] | fizeram[-no] |
| MRK.15.1 | levaram [-no] | levaram[-no] |
| LUK.19.27 | trazei [- os] | trazei[-os] |
| LUK.20.10 | mandaram [-no] | mandaram[-no] |
| JHN.4.24 | adorá [-lo] | adorá[-lo] |
| JHN.19.16 | levaram [-no] | levaram[-no] |
| ACT.7.9 | venderam [-no] | venderam[-no] |
| ACT.13.27 | condenarem [-no] | condenarem[-no] |
| ACT.13.29 | puseram [-no] | puseram[-no] |
| ACT.14.19 | arrastaram [-no] | arrastaram[-no] |
| ACT.17.19 | trouxeram [-no] | trouxeram[-no] |
| ACT.18.17 | feriram [-no] | feriram[-no] |
| ACT.23.24 | levem [-no] | levem[-no] |
| ACT.24.2 | acusá [-lo] | acusá[-lo] |
| ACT.27.40 | deixaram [-no] | deixaram[-no] |
| REV.10.4 | escrevê [-las] | escrevê[-las] |
| JOB.10.3 | [Parece] -te | [Parece]-te |
| PSA.139.6 | [alcançá] -lo | [alcançá]-lo |

## Reconstrução (revisar) (6)

Completam ou corrigem trechos com erro evidente. Conferir com outra tradução antes da publicação.

| Referência | Antes | Depois |
| --- | --- | --- |
| NUM.16.33 | ao Xeol, a a terra | ao Xeol, e a terra |
| PSA.17.7 | daqueles se se levantam | daqueles que se levantam |
| JOS.6.13 | andando e tocando l | andando e tocando trombetas. |
| 2SA.16.2 | em que s; | em que montem; |
| JER.49.5 | o Senhor o SENHOR dos exércitos | o Senhor DEUS dos exércitos |
| EZK.29.8 | o Senhor o SENHOR: | o Senhor DEUS: |
