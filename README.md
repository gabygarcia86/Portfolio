# Gaby Garcia's portfolio

Games, 3D models, digital art, comics, graphic design and websites.

Live site: <https://gabygarcia86.github.io/Portfolio/>

It's a static site with no framework and no build step, built the same way as [Gaby's Arcade](https://www.gabysarcade.com/) ([code](https://github.com/gabygarcia86/GabysArcade)). Edit a file, push, and the change goes live.

## Folders

```text
Portfolio/
├── index.html            Home
├── work.html             Every project, filtered by type
├── services.html         What I do and what I can make
├── resume.html           Resume, also the source of the PDF
├── about.html            About page
├── 404.html              "Page not found" page, and redirects from the old site's pages
├── data/
│   ├── work.js           ★ Every project. This is the file you'll edit most
│   └── images.js         Picture sizes, written by the image tool
├── downloads/            Resume PDF and the magazine feature
├── assets/
│   ├── css/site.css      All styling. Colors are at the top
│   ├── js/layout.js      Header, contact band and footer
│   ├── js/gallery.js     Galleries, filter and picture viewer
│   ├── fonts/            Oxanium and Sora, with their licenses
│   └── img/
│       ├── originals/    Full-size artwork, in a folder per type: 3d, 2d, comics, graphic-design…
│       ├── web/          Small, fast copies in matching folders, written by the image tool
│       ├── arcade/       Gaby's Arcade logo and game pictures
│       ├── commercial/   Covers of the commercial games I worked on
│       └── site/         Logo, portrait and the picture shown when the site is shared
├── icon/                 Site icons
└── tools/build_images.py Makes the web-sized pictures
```

## Preview locally

```bash
python -m http.server 8000
```

Then open <http://localhost:8000/>.

## Add artwork

1. Put the full-size picture in the folder that fits inside `assets/img/originals/`, such as `3d/`, `2d/` or `graphic-design/`.
2. Add a project to `data/work.js`:

   ```js
   {
     id: "space-llama",
     discipline: "3d",
     title: "Space Llama",
     note: "Model and textures",
     alt: "Llama in a space suit floating past the moon.",
     images: [
       "3d/Space Llama 01.jpg",
       { src: "3d/Space Llama 02.jpg", caption: "Texture maps" },
     ],
   },
   ```

3. Make the web-sized copies:

   ```bash
   pip install pillow
   python tools/build_images.py
   ```

If you skip step 3 the picture still shows, but it loads slower.

To change the small pictures under "What I do" on the home page, edit the `data-thumbs` lists of project `id`s in `index.html`.

## Update the resume

1. Edit `resume.html`.
2. Open it in Chrome, choose **Print**, then **Save as PDF** with **Headers and footers** turned off.
3. Save it as `downloads/Gabriel-Garcia-Resume.pdf`.
