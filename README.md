# Cazzarola — Caderno do Bar

Interface para consultar os 16 drinks e o xarope de açúcar da casa, com a identidade Cazzarola e revisão visual baseada no [Hallmark](https://github.com/nutlope/hallmark). O projeto é independente: as receitas e todos os assets usados estão neste repositório.

## Abrir

O site pronto está em `dist/index.html` e funciona aberto diretamente no navegador. Para servir localmente, com Node.js 18 ou superior:

```sh
npm run dev
```

Abrir `http://localhost:4173`. Não há dependências para instalar. As fontes do Google têm alternativas locais.

## Atualizar receitas

Editar [`content/DRINKS.md`](content/DRINKS.md) e gerar novamente:

```sh
npm run build
npm test
```

O build lê as receitas do MD, deriva as caipirinhas e variantes da receita base e copia os assets de `content/brand/`. Não lê arquivos fora deste projeto. Os arquivos em `dist/` são gerados; as alterações de interface devem ser feitas em `src/`.

## Estrutura

```text
content/
  DRINKS.md       Receitas e medidas, fonte do conteúdo
  brand/          Logo, pincel, paleta e referência da marca
src/              HTML, CSS e JavaScript da interface
scripts/          Build, servidor local e testes
dist/             Site pronto para abrir ou hospedar
```

## Hospedar

Executar `npm run build` e servir a pasta `dist/` em uma hospedagem estática. Não são necessárias variáveis de ambiente nem instalação de pacotes. A configuração local de Sites e os arquivos de trabalho do Hallmark ficam fora do Git.

## Uso

- Busca pelo nome do drink, sem exigir acentos.
- Drinks favoritos marcados com estrela e salvos neste navegador.
- Medidas e etapas das receitas fornecidas, com limão como padrão nas caipirinhas, saquerinha e caipiroskas e aviso de troca de fruta a gosto.
- Checklist de ingredientes e preparo guiado com avanço, retorno e reinício.
- Link direto de cada receita e busca na URL, com suporte ao histórico do navegador.
- Medidas nas etapas de preparo e avisos centralizados no Markdown, exibidos na consulta e no modo guiado.
- Cada aviso usa `[Etapa N]` no Markdown e aparece junto dessa etapa; a guarnição fica na finalização.
- Uso do gelo da coqueteleira ao transferir os drinks para o copo e notas de guarnição a gosto.
- No celular, a lista recolhe ao escolher um drink; o preparo guiado aparece antes dos ingredientes.
- Receitas disponíveis também sem JavaScript e para baixar em Markdown.

Não há funcionalidade de impressão, conta, banco de dados ou envio de informações. Favoritos persistem localmente; a marcação dos ingredientes e o avanço do preparo valem para a consulta atual.

## Verificação

Os testes verificam a extração do MD, as medidas das variantes, as instruções específicas e a atualização a partir da fonte. As fontes externas não são necessárias para usar as receitas.
