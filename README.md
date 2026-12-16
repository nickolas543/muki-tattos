# Muki Tattoo: Cinematic Landing Page

![Muki Tattoo cover](react/public/compartir.jpg)

## Hi, I'm Nickolas 👋

I'm a systems engineer. I build websites, web systems and applications.

This project is a landing page I made for **Muki Tattoo**, a tattoo artist who works at the client's home.

**Live site:** [mukitattos.netlify.app](https://mukitattos.netlify.app)

---

## About the project

The goal was a page that feels like a short film instead of a regular website. As you scroll, the camera moves through layered scenes, from the artist's hand holding the tattoo machine to the final booking screen.

The site is in Spanish, since that is the language of the studio's clients.

### Sections

| Section | What it shows |
| --- | --- |
| **Cover** | The artist's hand, the MK monogram and drifting smoke |
| **Service** | The at-home tattoo service |
| **Design** | How every piece starts as a hand-made drawing |
| **Technique** | Hygiene and precision |
| **Works** | Horizontal gallery of real tattoos, with a full-size viewer |
| **FAQ** | Price, booking, own designs, location, aftercare and minimum age |
| **Contact** | Booking form, WhatsApp and Instagram |

Phones get a shorter path: Cover, Works, FAQ and Contact.

## Features

- **Layered 2.5D parallax** driven by scroll, with a different transition between scenes
- **Custom animation engine** in plain JavaScript, with no animation libraries
- **Section indicator** and smooth travel to any part of the page
- **WhatsApp booking form** that writes the message for the client (idea, body area and size)
- **Ambient details** on desktop: floating dust, moving smoke and a shine across the logo
- **Animation switch** so each visitor can turn motion off
- **Link previews** with image, title and description for WhatsApp and social media
- **Custom icons** for the browser tab and the phone home screen

## Performance

- The HTML is pre-rendered at build time, so the content is there before the JavaScript runs
- Images load in stages, following the order of the scroll
- Phones get their own lightweight version:
  - Smaller cover and gallery images, less than half the download size
  - No continuous animations, particles or heavy shadows
  - Desktop-only scenes are never downloaded

## Tech stack

- **React 19** and **Vite 8**
- **Plain CSS** and a custom scroll engine
- **sharp** for image processing: color grading, transparent layers and resizing
- **Netlify** for hosting

## Project structure

```text
.
├── imagenes/            Source images
└── react/
    ├── public/          Optimized images, icons and link preview
    ├── scripts/         Image processing and pre-rendering
    └── src/
        ├── components/  Stage, top bar, section indicator and dialogs
        ├── content.js   All texts, contact details and gallery items
        ├── engine.js    Scroll timeline and animations
        └── styles.css
```

## Run it locally

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
cd react
npm install
npm run dev
```

To create the production build in `react/dist`:

```bash
npm run build
```

To change texts, contact details or gallery photos, edit `react/src/content.js`.

## Credits

- **Design and development:** Nickolas
- **Tattoos and brand:** Muki Tattoo ([@ink.by.muki](https://instagram.com/ink.by.muki))

The tattoo photos, logo and brand belong to Muki Tattoo.
