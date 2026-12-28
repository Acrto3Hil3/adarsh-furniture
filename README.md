# Adarsh Furniture, Ludhiana

A 3D furniture website where customers turn each piece around, change its wood, fabric and size, and send the design to the showroom on WhatsApp.

### [Open the live website](https://acrto3hil3.github.io/adarsh-furniture/)

[![Home page](docs/home.jpg)](https://acrto3hil3.github.io/adarsh-furniture/)

> Client preview. The furniture shown is sample designs, not the shop's actual stock.

## What it does

- **3D studio:** 25 pieces to rotate, zoom into and measure
- **Customising:** 5 woods and 30 fabric colours in bouclé, velvet, linen, corduroy and leatherette, plus sizes, woven finishes and table tops where they apply
- **WhatsApp enquiry:** the chosen piece, size, wood and fabric are written into the message
- **Saved designs:** customers keep several versions and ask about them together
- **Five rooms:** Living area, Bedroom, Dining, Office furniture and Outdoor living
- **Fabric and wood library, and a showroom page** with address, hours, directions and an enquiry form
- Works on phones and computers

| 3D studio | Dining |
|---|---|
| [![3D studio](docs/studio.jpg)](https://acrto3hil3.github.io/adarsh-furniture/#chesterfield-sofa) | [![Dining page](docs/dining.jpg)](https://acrto3hil3.github.io/adarsh-furniture/#dining) |

## Page links

| Page | Link |
|---|---|
| Home | https://acrto3hil3.github.io/adarsh-furniture/ |
| Living area | https://acrto3hil3.github.io/adarsh-furniture/#living |
| Bedroom | https://acrto3hil3.github.io/adarsh-furniture/#bedroom |
| Dining | https://acrto3hil3.github.io/adarsh-furniture/#dining |
| Office furniture | https://acrto3hil3.github.io/adarsh-furniture/#office |
| Outdoor living | https://acrto3hil3.github.io/adarsh-furniture/#outdoor |
| Fabrics and woods | https://acrto3hil3.github.io/adarsh-furniture/#fabrics |
| Showroom | https://acrto3hil3.github.io/adarsh-furniture/#showroom |

## Built with

HTML, CSS, JavaScript and [Three.js](https://threejs.org). There is no build step. It is hosted on GitHub Pages, and every push to `main` updates the live site.

## Run it on your computer

```bash
git clone https://github.com/Acrto3Hil3/adarsh-furniture.git
cd adarsh-furniture
npx serve .
```

Opening `index.html` directly will not work, because browsers block 3D files opened that way.

## Where to change things

| To change | Edit |
|---|---|
| WhatsApp number | `WHATSAPP` in `js/data.js`, and the links in `index.html` |
| Pieces, rooms, sizes, colours | `js/data.js` |
| Address, hours, page text | `index.html` |
| Product photos and room pictures | `img/` (keep the same file names) |
| 3D models | `models/` (each `.json` holds a base64 GLB, with its textures beside it) |

## Moving to the client's domain

1. Remove `<meta name="robots" content="noindex">` from `index.html` so Google can list the site.
2. Change the `og:image` address in `index.html` to the new domain.
3. In this repository, open Settings, Pages, Custom domain.

## Credits

3D models and textures from [Poly Haven](https://polyhaven.com) and [ambientCG](https://ambientcg.com) (CC0). The curved chaise sofa is based on Glam Velvet Sofa, © 2021 Wayfair, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), recoloured. The modular sofa, bed, wardrobe and garden sofa were made for this project.
