# Product Information Management

[Português (Brasil)](README.pt-BR.md) · [Automated checks](https://github.com/pedrodenadai29/product-information-management/actions) · [Visual portfolio](https://github.com/pedrodenadai29/pedrodenadai29/blob/main/docs/portfolio-previews.md)

## Overview

Web application for managing product information and tracking portfolio revisions, with category-based browsing, technical attachments and completion indicators. The public repository is a frontend demonstration; integrated features require a separately authorized data service.

## Features

- Product registration and lookup by category.
- Independent registration, first-review and second-review progress tracking.
- Filters, search, notes, technical attachments and charts.
- Supabase synchronization with a local browser cache.

## Visual demonstration

The frontend requires a separate, authorized data-service configuration for integrated features. No verified standalone application screenshot is included.

## Technology stack

HTML, CSS, JavaScript, Supabase JS, PostgreSQL and browser local storage.

## Installation and usage

Copy `config.example.js` to `config.js` and configure only an authorized Supabase project URL and public/publishable key. Review RLS and attachment permissions. Serve the frontend locally with Python 3:

```bash
python -m http.server 8000
```

Open `http://localhost:8000`.

## Data, security and limitations

The public repository does not include the operational database exports. Never publish local configuration or use a service-role key in a browser. A public key does not replace RLS or server-side authorization. A frontend preview does not validate the integrated environment.

## Project documentation

[Project context](PROJECT_CONTEXT.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md)

The original Portuguese documentation is preserved in [README.pt-BR.md](README.pt-BR.md), including additional configuration details and limitations.
