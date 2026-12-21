# Frota ICONIQ PT — dashboard

Dashboard da frota ativa ICONIQ PT (Auto Union), alojado no GitHub Pages.

- `index.html` — o dashboard (abre `data/frota_iconiq.json`).
- `data/frota_base.json` — lista master das viaturas por vender, com valores de venda da folha OP MARGIN (residual, +3%, COM IVA, margem, saída prevista) (folha "dashboard a cosntruir " do ficheiro OpMargin-Fleet ICONIQ PT, SharePoint FROTA/Defleet 26).
- `data/wheelsys_latest.csv` — Localização e Situação de cada matrícula, do WheelSys (Vehicle List Report, date basis Today).
- `data/frota_iconiq.json` — base + WheelSys, sem viaturas em defleet. É o que o dashboard mostra.
- `scripts/merge_base.py` — `python3 -I scripts/merge_base.py data/frota_base.json data/wheelsys_latest.csv data/frota_iconiq.json`
- `scripts/build_frota.py` — reconstrói a partir do Excel master: `python3 -I scripts/build_frota.py master.xlsx data/wheelsys_latest.csv data/frota_iconiq.json x`

Atualização: tarefa agendada diária às 11h (Lisboa) — lê o WheelSys, corre o merge e publica aqui.

Atenção: repositório público — matrículas, VIN e valores da frota ficam visíveis na internet.

## Controlo de Frota (pasta `controlo/`)

Versão pública do dashboard de controlo Targa, Fidelidade e WheelSys: https://rafa180473.github.io/frota-iconiq-pt/controlo/

- `controlo/index.html` — a página (abre `controlo/data.json`).
- `controlo/data.json` — dados sem nomes de clientes, números de contrato, posições GPS nem sinistros.

## Processo de venda (separador "Processo de venda")

- `data/processo_venda.json` — situação de cada processo de venda (5 fases, 16 passos da Lista de Verificação da Liquidação Antecipada de Leasing), gerada todos os dias a partir dos issues do repositório privado `iconiq-processo-venda` e cruzada com `frota_base.json`, `wheelsys_latest.csv` e `vendidas.json`. Sem nome de cliente nem n.º de contrato.
- Geração: `gh api "repos/RAFA180473/iconiq-processo-venda/issues?state=all&per_page=100" --paginate > issues.json` e depois `python3 -I <iconiq-processo-venda>/scripts/sync_processo.py issues.json data data/processo_venda.json`.
- A equipa escreve nos issues (um por viatura); este dashboard só lê.

### Gravar sem conta GitHub (Cloudflare)

A equipa entra no dashboard com um código pessoal. O dashboard envia as alterações para `functions/api/gh/[[path]].js`, uma Cloudflare Pages Function em `https://frota-iconiq-pt.pages.dev/api/gh/`, que grava nos issues com uma única chave GitHub guardada no Cloudflare e escreve o nome de quem gravou. Segredos a definir no projeto Cloudflare Pages `frota-iconiq-pt` (Settings → Variables and Secrets, Production): `GITHUB_TOKEN` e `PV_USERS` (`Nome=código; Nome=código`).
