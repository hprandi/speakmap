# Naming

- Everything in the repository is in English (EN-US), except the texts of the other languages in their translation files.
- Files are PascalCase and named after what they export (`WebSpeechTranscriber.ts`).
- Translation files follow the i18next layout instead: a folder named after the language code and a file named after the namespace (`locales/pt-BR/translation.json`).
- Folders are lowercase, kebab-case when they have several words (`transcriber/web-speech/`).
- Each implementation of a swappable component has its own subfolder (`interpreter/claude/`).
- Shared types and contracts live in `domain`.
