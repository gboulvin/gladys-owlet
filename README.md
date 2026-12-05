# Owlet

Owlet baby monitors (Smart Sock): heart rate, oxygen, movement, battery. Cloud only (the monitors have no local API).

_Intégration Owlet pour Gladys Assistant._

An external integration for [Gladys Assistant](https://gladysassistant.com), built with the official SDK [`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js) (`^0.16.1`), from the [official JavaScript template](https://github.com/GladysAssistant/integration-template-js).

> Unofficial integration, not affiliated with Owlet, and not a medical device.

## Install

From Gladys: **Integrations** → external integrations store → **Owlet** → **Install**.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Develop

```bash
npm install
npm test
npm run lint
npm run format:check
```

Edit in the browser: https://github.dev/gboulvin/gladys-owlet · Open in a codespace: https://codespaces.new/gboulvin/gladys-owlet

The Docker image is published by the **Release** workflow as `ghcr.io/gboulvin/gladys-owlet:1.0.0`. SDK reference: [SDK README](https://github.com/GladysAssistant/integration-sdk-js#readme). Manifest and release process: [template README](https://github.com/GladysAssistant/integration-template-js#readme).

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
