# Guia Rápido de Ativação — Google Firebase (`kidslearncode-f3a53`)

A migração do código para o Google Firebase está concluída. Para ativar o projeto em produção (incluindo `https://kids-learn-code.vercel.app/`), siga estes 4 passos no Console do Firebase:

## 1. Ativar Autenticação (Email/Senha) e Autorizar o Domínio do Vercel
1. Acesse o [Console do Firebase](https://console.firebase.google.com/project/kidslearncode-f3a53/authentication/providers).
2. Em **Sign-in method**, ative apenas **E-mail/senha**.
3. Em **Authentication > Settings > Authorized domains**, clique em **Adicionar domínio** e inclua:
   - `kids-learn-code.vercel.app`

## 2. Criar o Banco Cloud Firestore
1. Acesse **Build > Firestore Database** e clique em **Create database** (modo Produção, região `southamerica-east1` recomendada para o Brasil).
2. (Opcional recomendado) Em **Firestore > TTL**, ative política de TTL na coleção `p2p_rooms` no campo `expiresAt` para limpeza automática de salas antigas de código de amigo.

## 3. Publicar as Regras de Segurança e Índices
No terminal, na raiz do projeto:
```bash
npx firebase-tools login
npx firebase-tools use kidslearncode-f3a53
npx firebase-tools deploy --only firestore:rules,firestore:indexes
```

## 4. Migrar os 14 Usuários Atuais e a Ilha Oficial
1. No Console do Firebase, vá em **Configurações do Projeto > Contas de serviço > Gerar nova chave privada** e salve o arquivo como `serviceAccountKey.json` na raiz do projeto (não commitar este arquivo — já está fora do deploy).
2. Execute:
```bash
npm install firebase-admin
GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json node tools/migrate-to-firebase.mjs
```
- Todas as 14 contas existentes serão importadas **preservando as senhas bcrypt atuais**.
- `server/data/global_world_map.json` será salvo como a **Ilha Oficial inicial** (`world_maps/global`) em chunks seguros de 200 KB.
