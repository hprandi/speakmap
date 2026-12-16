# Speakmap

**[Start using Speakmap at speakmap.io](https://speakmap.io)**

**Think out loud. Watch your ideas take shape.**

Speakmap is an open-source, voice-driven mind mapping tool. Hold `Space`, speak your mind, and release. Speakmap interprets your words, updates the map, and brings your ideas to life visually.

Less time organizing. More time thinking.

## Getting started

No installation required.

1. Visit [speakmap.io](https://speakmap.io).
2. Connect your Anthropic API key.
3. Allow microphone access.
4. Start thinking out loud.

## Bring your own key

Speakmap uses your own Anthropic API key to interpret voice commands. Speakmap itself is free to use — you only pay for your actual API usage, billed directly by Anthropic.

To create an API key:

1. Sign in or create an account on the [Claude Console](https://platform.claude.com).
2. Set up billing and add API credits.
3. Go to [API Keys](https://platform.claude.com/keys/api-keys) and create a new key.
4. Copy your API key and paste it into Speakmap.

Your key is stored only locally in your browser and used to communicate directly with the Anthropic API. We recommend using a dedicated API key with a spending limit.

## Browser support

Speakmap uses the Web Speech API for speech recognition and currently supports Chrome, Edge, and Safari.

## Local development

You'll need Node.js 20.19+ or 22.12+.

```bash
git clone https://github.com/hprandi/speakmap.git
cd speakmap
npm install
npm run dev
```

Open the local URL shown in your terminal (usually `http://localhost:5173`).

## Contributing

Contributions are welcome! See the [contribution guidelines](CONTRIBUTING.md).

## License

Speakmap is open source under the [GPL-3.0 License](LICENSE).
