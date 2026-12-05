# Rebuilding an existing page as editable code

Original workflow for this kit. Only clone pages you own, or have permission to reproduce, and respect licences of fonts, images and text.

1. Map the work. Read the project's framework and routes. List each source URL and where it will live locally (route and files). Query and fragment variants are usually states of one route.
2. Observe before building. Open the page at desktop and mobile widths and scroll top to bottom (lazy media). Try menus, tabs, accordions, carousels and hover states. Note whether each change is driven by scroll, click, hover or time; a click imitation of a scroll-driven section is a different product.
3. Read declared values (computed styles, CSS variables) instead of guessing from one rendering. Save labelled screenshots (viewport, scroll position, state).
4. Write one short brief: section order, typography, measurements, asset mapping, interactions.
5. Build shared parts first: fonts, colours, container width, routes, shared components with every observed state. Prefer CSS for layout and simple motion.
6. Use the source's real text and the files it actually loads. Track source URL to local asset path and check type and size.
7. Compare source and local at the same viewport, scroll position and state. Fix drift. Disclose anything you could not reproduce.
8. Deliver working, editable code. Screenshots, iframes and copied production bundles are references only.
