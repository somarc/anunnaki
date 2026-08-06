# Anunnaki — The Clay Remembers

A cinematic Adobe Edge Delivery Services experience built around an eight-part visual series exploring Anunnaki lore as myth, artifact, and cultural afterimage.

## Experience

- Full-bleed motion hero: **The Clay Remembers**
- Eight scroll-driven `tablet-sequence` fragments
- Interactive `omen-oracle` reading
- Motion-aware and reduced-motion treatments
- DA-authored content and media; the code repository contains no authored page fixtures

## Environments

- Preview: <https://main--anunnaki--somarc.aem.page/>
- Live: <https://main--anunnaki--somarc.aem.live/>
- DA source: `somarc/anunnaki`

## Local development

```sh
npm install
node /Users/mhess/aem/aem-code/da/da-cli/bin/da.js up
```

DA is the content source of truth. Use the local DA CLI for content, preview, and audit operations.

## Quality

```sh
npm run lint
```

# Generated delivery derivatives
media/videos/ contains browser-compatible H.264 and VP9 derivatives of the DA-managed visual series. DA remains the source of truth for authored content and source media.
