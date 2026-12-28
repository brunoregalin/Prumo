# Prumo

Aplicativo de campo para cadastrar, visitar e prospectar obras (Android e iOS). Funciona sem internet: obras, visitas, fotos e sugestões por fase ficam no banco local do aparelho.

## Rodar

Requer Node 24.

```
npm install
npm run dev       # no navegador
npm test          # testes
npm run android   # compila e atualiza o projeto em android/
npm run ios       # compila e atualiza o projeto em ios/ (abrir no Xcode, em um Mac)
```

Para gerar o APK de teste, com o Android SDK instalado: `npm run android` e depois `cd android && ./gradlew assembleDebug`.

## Onde fica cada coisa

- `src/dominio.ts`: fases, cores, base de sugestões e tipos dos registros
- `src/banco.ts`: banco local (Dexie/IndexedDB) e exclusões
- `src/kml.ts`: arquivo do Google Earth
- `src/backup.ts`: cópia de segurança e restauração
- `src/telas/`: telas

## Ainda não existe

- Login da equipe e sincronização na nuvem. Os registros já guardam `atualizadoEm` e `excluidoEm` para isso.
- Análise das fotos por IA. As sugestões atuais vêm da fase escolhida e do catálogo do usuário.
