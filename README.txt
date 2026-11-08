monga.tech

The code for my portfolio and website, monga.tech: experience, projects (medical devices,
prosthetics, CAD, AI tools) and how to reach me.

Tech stack
Plain HTML, CSS and JavaScript, no build step. Self-hosted JetBrains Mono, AVIF/JPEG photos,
and Lenis (MIT, in assets/vendor/lenis) for smooth wheel scrolling on desktop.

Run it locally
The site uses root-relative paths (/assets/...), so serve the repo folder as the web root:

  git clone https://github.com/akcheeto/monga-tech.git
  cd monga-tech
  python3 -m http.server 8080

then open http://localhost:8080. Opening index.html straight from the disk won't load the assets.

Hosting notes
- Serve the repo root as the site root, with gzip (or brotli) for HTML, CSS and JS.
- 404.html is the not-found page; point the server at it (nginx: error_page 404 /404.html;).
- projects/<name>/ are the share links for each project: they carry that project's link
  preview and send people on to the home page, which opens that project.
- portfolio/ redirects the old /portfolio/ address to the portfolio view.

Feedback is welcome: open an issue or reach out directly.

AK
