# MATRIXX GLOBAL - marketplace storefront

Production storefront for the MATRIXX Global marketplace. One central Matrixx
backend API; this repository is the front end only.

## What it is

- Vanilla ES modules, no build step, no runtime dependencies.
- Premium black-and-gold identity (Playfair Display, Inter, JetBrains Mono).
- Every figure on the page comes from the live Matrixx API. Nothing is mocked.
- Two sales channels are surfaced honestly: the MATRIXX Store catalogue
  (browsable, purchased at the store) and MATRIXX-native seller listings
  (purchased through MATRIXX checkout).

## Routes

    /                    Home
    /marketplace         Catalogue with filters, sort and URL state
    /brands              Collections index
    /brand/:slug         Collection page
    /merchants           Approved stores and catalogue brands
    /product/:id         Product detail (native id or store handle)
    /cart                Bag
    /checkout            Checkout (guest or signed-in)
    /order/:code         Order confirmation
    /track               Order tracking
    /orders              Order history
    /messages            Seller conversations
    /profile             Account
    /settings            Settings
    /subscription        Packages
    /complaints          Complaints
    /sign-in /sign-up    Authentication
    /sell                Seller application
    /seller              Seller centre
    /marketplace/create  Create a listing
    /admin               Administration

## Configuration

The API base is resolved at runtime in assets/js/config.js. The first
candidate that answers /health wins, and the choice is cached in
localStorage. Add a production worker to the top of that list when it is
deployed.

    export const API_CANDIDATES = [
      "https://matrixx-marketplace-api-staging.matrixxglobalstaging.workers.dev",
      "https://matrixx-marketplace-api.matrixxglobalstaging.workers.dev",</n    ];

## Local development

    python3 -m http.server 8080

The app needs an API host that allows the page origin. For local work, run a
same-origin proxy in front of the Matrixx API and set
localStorage["matrixx.apiBase"] to the proxy origin.

## Deploying

    export CLOUDFLARE_API_TOKEN=...
    node tools/decode-images.mjs
    npx wrangler pages deploy . --project-name matrixx-marketplace --branch main

or simply: bash tools/deploy.sh

Image binaries are stored as .jpg.b64 in assets/img so the tree stays
text-safe for git and CI. tools/decode-images.mjs restores them before the
build; the Pages build command is: node tools/decode-images.mjs

## Source layout

    index.html            Shell
    404.html              SPA fallback
    _routes.json          Cloudflare Pages routing
    _headers              Security headers
    assets/css            Design system
    assets/js/config.js   API base, brands, navigation
    assets/js/api.js      API client
    assets/js/state.js    Session, bag, theme
    assets/js/ui.js       Shared components
    assets/js/pages/      Page modules
    assets/js/main.js     Router and application shell
    tools/                Image decoder and deploy script
