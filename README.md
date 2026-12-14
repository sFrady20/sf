# SF26

Steven Frady’s [portfolio](https://www.stevenfrady.com), project archive, developer tools and Genuary gallery. Built with Next.js, React, TypeScript, Earthling UI and Tailwind. Geist, Optiker-K and Zighead are served locally.

## Development

```sh
bun install
bun run dev --hostname 127.0.0.1 --port 3260
```

The postinstall script copies FFmpeg for the browser audio tools. The music files use Git LFS.

## Portfolio content

- `src/data/profile.ts` contains the bio, public contact links and structured identity.
- `src/data/experience.ts` contains the work history and education.
- `src/data/projects.ts` drives the work index, project pages, command search, sitemap and plain-text and JSON exports. The first three entries lead the homepage. Their art direction lives in `Cover` in the home page.
- `public/projects/` holds the covers and demos. By default a project uses its slug and the `.webp` extension. The optional `image` field overrides the filename. The optional `video` field is a WebM basename.
- `/llms.txt` and `/portfolio.json` are public. Keep project notes, credits and links suitable for publication. Copying the profile only writes public text to the visitor’s clipboard.

The homepage shader starts automatically. Visitors who prefer reduced motion can start it manually. A gallery still covers startup and remains visible without WebGL 2. The shader gallery, Chromecast receiver and developer tools have their own routes. The site opens in dark mode and remembers theme choices. Ctrl+K or Cmd+K searches projects, tools and commands.

## Checks

Keep the site running on port 3260 in a separate terminal while running these checks.

```sh
bun run typecheck
bun run test:portfolio
bun run build
```

The tests use Playwright Core with a local Chrome installation. Set `CHROME_CHANNEL=msedge` to use Edge, or `PORTFOLIO_URL` for a different local address. The suite checks project metadata and media, the public exports, short-screen navigation, reduced motion, theme switching, keyboard search, filters and return navigation.
