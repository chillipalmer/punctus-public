# Deploying

Punctus is a static site on Cloudflare Pages (Vite preset, build command `npm run build`, output
directory `dist`, `NODE_VERSION` = `22`). To keep within the Pages Free plan's build allowance,
automatic deployments are paused, and the project owner deploys once per finished milestone
(for example, each completed species).

To deploy main, from a computer or a phone browser:

1. Open the Cloudflare dashboard, then **Workers & Pages**, then the **punctus-public** project.
2. Under **Settings**, then **Build**, then **Branch control**, turn on
   **Enable automatic production branch deployments**.
3. Merge a pull request into main, or push to main. The push starts the production build.
4. When the deployment shows Success, turn the setting off again.

The production site is at <https://punctus-public.pages.dev>. Previews are not built while
automatic deployments are off.
