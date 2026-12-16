# Como gerar o APK de teste (Android)

O Fala Comigo é compilado na nuvem pelo **EAS Build**, o serviço de build da Expo. O perfil `preview` do `eas.json` gera um **APK**, que se instala direto no celular, sem passar pela Play Store.

> Conferido em 16/12/2026 com a documentação da Expo (links no fim). Se o nome de um botão ou menu não bater com o que aparecer na tela, vale o que a documentação disser.

## Resumo (para quem já sabe como é)

```sh
git clone -b claude/piano-das-boquinhas https://github.com/clebersana/falacomigo.git fala-comigo
cd fala-comigo
npm install
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

Quando o build terminar, abra o link dele no celular e instale o APK. Os detalhes de cada passo estão abaixo.

## Dados do projeto

| O quê | Valor |
| --- | --- |
| Projeto na Expo | `fala-comigo` |
| ID do projeto (EAS) | `7b80dc21-4c8f-4e00-8e01-23b8c6abb9eb` (em `app.json`, campo `extra.eas.projectId`) |
| Pacote Android | `com.clebersana.falacomigo` |
| Perfil para testar no celular | `preview` (em `eas.json`; gera APK) |
| Conta Expo | a mesma que criou o projeto. O nome da conta não está no repositório; se não lembrar, procure o projeto `fala-comigo` em [expo.dev](https://expo.dev) |

## Antes de começar (só na primeira vez)

- Uma conta em [expo.dev](https://expo.dev): a mesma de antes.
- Git e Node.js 22 (22.13 ou mais novo, a mesma versão que o perfil `preview` usa no build).
- Mais nada: os comandos usam `npx eas-cli@latest`, que baixa o EAS CLI na hora. Se preferir instalá-lo uma vez (`npm install --global eas-cli`), basta trocar `npx eas-cli@latest` por `eas` nos comandos.

## Opção A: pelo terminal (recomendada)

1. **Baixe o código** da branch que quer testar:

   ```sh
   git clone -b claude/piano-das-boquinhas https://github.com/clebersana/falacomigo.git fala-comigo
   cd fala-comigo
   ```

   Já tem a pasta? Atualize com `git fetch origin`, `git checkout claude/piano-das-boquinhas` e `git pull`.
   Troque o nome da branch pela que quiser testar (por exemplo `main`, depois que ela receber as novidades).

2. **Instale as dependências:** `npm install`

3. **Entre na Expo:** `npx eas-cli@latest login`. Para conferir quem está logado: `npx eas-cli@latest whoami`.

4. **Gere o APK:**

   ```sh
   npx eas-cli@latest build --platform android --profile preview
   ```

   - Se o terminal perguntar se pode instalar o pacote `eas-cli`, responda `y`.
   - Na primeira vez, ele pode perguntar sobre o *keystore* (a chave que assina o app). Se a conta ainda não tiver um, aceite gerar um novo: ele fica guardado nos servidores da Expo e é reaproveitado nos builds seguintes. Se a chave mudar, o Android não deixa instalar a versão nova por cima da antiga.
   - O terminal envia o projeto para a Expo, o que pode levar um tempo.

5. **Acompanhe o build.** O terminal mostra o link da página do build e espera terminar (vários minutos). Também dá para acompanhar em [expo.dev](https://expo.dev), no menu **Builds** do projeto (é lá que ficam os builds anteriores), ou com `npx eas-cli@latest build:list`.

6. **Instale no celular.** Na página do build, o botão **Install** (e um QR code) leva ao APK:
   - No celular Android, escaneie o QR code com a câmera para abrir o link no navegador e toque em **Install** para baixar o `.apk`. Depois abra o arquivo baixado.
   - Ou, no computador, clique em **Install**, copie o link em **Send a link to a device** e mande para o celular.
   - O Android pode pedir para permitir a instalação de apps de fontes desconhecidas (do navegador ou do app Arquivos). Autorize só para essa instalação.
   - Com o celular ligado ao computador por cabo (depuração USB ativada), também funciona: `adb install caminho/do/arquivo.apk`.

## Opção B: pelo site da Expo (sem terminal)

É um caminho mais trabalhoso de preparar. Segundo a documentação da Expo, antes de usá-lo é preciso:

- Ter feito antes, com sucesso, um build para Android pelo terminal (Opção A).
- Ter uma conta do GitHub vinculada à sua conta Expo (em **Account settings**, seção **Connections**), com acesso ao repositório.
- Instalar o **Expo GitHub App** e ligar o repositório ao projeto, em expo.dev, no projeto, na página **GitHub** (é preciso ser Owner ou Admin da conta Expo).
- Definir `image` para Android no perfil usado (por exemplo `"latest"`). Hoje o perfil `preview` não tem isso; se o site recusar o build por esse motivo, o `eas.json` precisa ser ajustado. Mudar a imagem pode mudar as ferramentas usadas no build, então vale testar depois.

Com tudo pronto, para gerar um build:

1. Em expo.dev, abra o projeto `fala-comigo` e vá em **Builds**.
2. Clique em **Build from GitHub**.
3. Escolha o Git ref (branch, commit ou tag; a branch precisa ter sido enviada ao GitHub), a plataforma **Android** e o perfil **preview**.
4. Quando terminar, instale como no passo 6 da Opção A.

## Cuidados

- **Gere o build a partir de um clone novo** (passo 1), não da pasta de trabalho antiga. O EAS manda para a Expo um clone do repositório com a sua pasta de trabalho copiada por cima, inclusive arquivos que ainda não foram para o Git. Este projeto tem um `.easignore`, e a Expo usa o `.easignore` no lugar de todos os `.gitignore`: arquivos que só estão no `.gitignore` (rascunhos, gravações, ambientes virtuais) seriam enviados junto. Num clone novo não existe nada disso.
- **Cada mudança no código pede um build novo.** O APK instalado não se atualiza sozinho (o projeto não usa `expo-updates`).
- **Use sempre o perfil `preview` para testar.** O `production` gera um `.aab`, o formato da loja, que não instala direto no celular. O `development` é para o "development client", que este projeto não usa.
- **Segredos:** nunca coloque senha da Expo, token (`EXPO_TOKEN`) nem chaves de assinatura no repositório, mesmo que ele seja privado. A senha só se digita no seu terminal ou no site da Expo.

## Problemas comuns

| Sintoma | O que fazer |
| --- | --- |
| "App não instalado" ou conflito com um app já instalado | Desinstale a versão antiga e instale de novo. Isso normalmente apaga o progresso salvo no aparelho. |
| Erro dizendo que a versão do EAS CLI é antiga (o `eas.json` pede `>= 21.7.0`) | Use `npx eas-cli@latest` ou atualize com `npm install --global eas-cli`. |
| Erro de permissão ou de projeto não encontrado | Provavelmente é a conta errada. Confira com `whoami`; troque com `logout` e `login`. |
| `Project archive is too big. Maximum allowed size is 2.0 GB.` | A pasta tem arquivos demais (ambientes virtuais, gravações). Gere o build a partir de um clone novo. |
| O build falhou na nuvem | Abra a página do build, veja o log da etapa que falhou e copie o trecho do erro. |

## Roteiro de teste no celular

1. O app abre e a Trilha carrega.
2. **Formas:** arraste uma peça até o buraco certo (deve ser aceita) e outra até um buraco errado (não deve ser aceita).
3. **Piano das Boquinhas** (Sala da casa, Jogos Livres e a Trilha): toque nas teclas e ouça os sons. Na primeira vez aparece um cartão com **Ligar o microfone** e **Agora não**. Ao ligar, o Android pede a permissão do microfone: aceite, faça um som com a voz e veja se aparece "Estou ouvindo você" e a tecla acende. O jogo só mede o volume da voz; não reconhece qual vogal foi dita.
4. **Trilha:** ao terminar a atividade, **Próxima Atividade** volta para a Trilha e a rotina avança.
5. As vozes do Piano das Boquinhas são sintéticas e provisórias, até chegarem as gravações humanas.

Se algo travar, anote a tela e o que estava sendo feito: ajuda muito a achar o problema.

## Referências

- [Create your first build (EAS Build)](https://docs.expo.dev/build/setup/)
- [Build APKs for Android Emulators and devices](https://docs.expo.dev/build-reference/apk/)
- [Create and share an internal distribution build](https://docs.expo.dev/tutorial/eas/internal-distribution-builds/)
- [Trigger builds from the Expo GitHub App](https://docs.expo.dev/build/building-from-github)
- [Project upload process](https://docs.expo.dev/build-reference/project-upload/)
- [Ignore files via .easignore](https://docs.expo.dev/build-reference/easignore/)
