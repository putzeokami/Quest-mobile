# Quest Mobile

Casa virtual em 3D para celular Android: terraço ao pôr do sol, painéis curvos flutuantes, barra universal e dois controles de movimento com laser.

## Abertura e contas

Tela preta, animação, logo, conta local, voo até o terraço e painel Home. O cenário é montado durante a animação.

A conta é fictícia e fica só no aparelho, sem servidor. Cada conta tem os próprios ajustes, pessoas, sites, favoritos e capturas. A senha é opcional e guardada como resumo SHA-256 com sal. Ela separa os perfis, mas não criptografa os dados, então não use uma senha importante. Não existe recuperação de senha.

## Gerar o APK pelo GitHub (dá para fazer no celular)

1. Crie um repositório e envie o arquivo `VR-Home-Mobile-Projeto.zip` (Add file → Upload files).
2. Add file → Create new file, com o nome `.github/workflows/apk.yml`. Cole o conteúdo do arquivo `apk.yml` e salve.
3. Abra a aba **Actions**, toque em **Gerar APK** e espere terminar. Se der erro, copie o texto em vermelho.
4. No fim da página da execução, baixe **VR-Home-Mobile-APK**. É um ZIP com o APK dentro.

No computador, também dá para abrir a pasta `android` no Android Studio e usar Build → Build APK.

## Instalar (Android 8 ou mais novo)

1. Extraia o ZIP e toque no `VR-Home-Mobile.apk`.
2. Se o Android pedir, libere "Instalar apps desconhecidos" para o app de arquivos.
3. Para ver as notificações do celular dentro do Quest Mobile: Configurações → Android → Acesso às notificações.
   No Android 13 ou mais novo pode ser preciso antes ir em Informações do app → três pontinhos → Permitir configurações restritas.

## O que só funciona no APK

Lista e abertura de apps instalados, notificações do Android, volume e brilho do celular, galeria, armazenamento e atalhos do sistema. No navegador, essas partes avisam que não estão disponíveis.

## Limites

- O celular mede só rotação (3DoF). Posição da cabeça e das mãos (6DoF) não existe aqui, e o app não finge ter.
- Apps abrem por cima do Quest Mobile, em tela cheia. O Android não deixa um app comum colocar outro dentro de um painel 3D.
- "Transmitir" abre o espelhamento de tela do Android. Não há live para redes sociais.
- A gravação pega a cena 3D e o microfone, se ligado. Não grava outros apps.

## Código

- `web/src/world`: céu, montanhas, plantas, terraço e texturas, tudo gerado por código
- `web/src/controllers`: modelo 3D dos controles, laser e salto
- `web/src/ui`: painéis curvos, barra, teclado e as páginas
- `web/src/core`: abertura, contas, entrada, ponte com o Android, mídia, som e estado
- `web/src/vr`: modo VR Box
- `android`: app nativo em Java, sem bibliotecas externas

Para mudar a cena: `cd web && npm install && npm run build`. O resultado vai para `web/dist` e para dentro do projeto Android.

A chave de assinatura é criada na compilação e não fica no repositório. Se ela mudar, o Android pede para desinstalar a versão anterior. Ela serve só para testes. Antes de publicar em loja, crie outra e guarde em segredo.

Usa Three.js (MIT), Lucide (ISC) e a fonte Inter (OFL). Projeto independente, sem ligação com a Meta e sem arquivos, marcas ou código dela.
