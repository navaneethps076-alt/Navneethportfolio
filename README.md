# NAVANEETH — Digital Growth Portfolio

A responsive, single-page portfolio built with HTML, CSS, and vanilla JavaScript. The hero uses Three.js for an interactive gold sculpture; GSAP and ScrollTrigger animate section reveals. If those CDN libraries are unavailable, the page still works with a CSS hero glow and native reveal animations.

## Run locally

1. Install [Node.js](https://nodejs.org/) if it is not already installed.
2. Open this folder in VS Code (`File → Open Folder…`).
3. Open VS Code’s integrated terminal and run:

   ```sh
   npm start
   ```

4. Visit **http://localhost:3000** in your browser. Stop the server with `Ctrl+C`.

## Personalize before sharing

- Replace the example testimonial names and project cards in `index.html` with real work and client-approved reviews.
- Use **Add your portrait** and **Add a project** in the page to preview your own images. These image previews are held in browser memory and are not uploaded or saved when the page reloads.
- Select **Edit your stats** to change the results. Those values persist in local storage on the current browser.
- Update the WhatsApp number, Instagram and LinkedIn profile URLs in `index.html`.
- In `script.js`, replace `hello@navaneeth.com` in the contact form handler with the email address that should receive enquiries. Submitting the form opens a prefilled email draft in the visitor’s mail app; a backend or form service is needed for direct message delivery.

Three.js, GSAP, ScrollTrigger, and the Google Fonts are loaded from CDNs, so those enhancements need an internet connection. The project itself has no npm dependencies.
