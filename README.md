# Adarsh Furniture website

Plain HTML and Three.js. There is no build step.

Run it locally: `npx serve .` (opening index.html directly will not work, because browsers block modules on file://).
Put it online: upload this whole folder to any static host, such as Netlify, Vercel or cPanel hosting.

| To change | Edit |
|---|---|
| WhatsApp number | `WHATSAPP` in `js/data.js`, and the links in `index.html` |
| Pieces, rooms, sizes, default finishes, colours | `js/data.js` |
| Address, hours, page text | `index.html` |
| Product photos and room pictures | `img/` (keep the same file names) |
| 3D models | `models/` (each .json holds a base64 GLB; its textures sit beside it. Materials are named wood, fabric, accent or metal) |

Credits: 3D models and textures from Poly Haven and ambientCG (CC0). `velvetsofa.json` is based on Glam Velvet Sofa, (c) 2021 Wayfair, CC BY 4.0, recoloured. Keep that credit in the footer while the sofa is used. The modular sofa, bed, wardrobe and garden sofa were made for this site.

## Going live on the client's domain

1. Remove `<meta name="robots" content="noindex">` from `index.html` so Google can list the site.
2. Change the `og:image` address in `index.html` to the new domain.
3. In the GitHub repository, open Settings, Pages, Custom domain.
