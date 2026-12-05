# Apple platforms: pointers and a short checklist

Apple's Human Interface Guidelines are Apple's content, so this kit does not copy them. Open the page for the thing you are building: `https://developer.apple.com/design/human-interface-guidelines/<slug>`, where the slug is the section name in lowercase with hyphens (for example `tab-bars`, `sf-symbols`, `typography`, `color`, `accessibility`, `layout`, `buttons`).

How to use: identify the platform first (iOS, iPadOS, macOS, watchOS, tvOS, visionOS), then read Foundations, the relevant Patterns, then each Component you use.

Short checklist (the kit's own words):
- Use system components and system text styles before custom ones; support Dynamic Type.
- Touch targets at least 44x44 pt on iOS; keep primary actions in thumb reach.
- Support light and dark appearance and the system accent colour; use semantic colours.
- Use SF Symbols (or a matching set) with consistent weight.
- Respect safe areas and window resizing; test on the smallest and largest device.
- Navigation: tab bar for top-level sections, back button for hierarchy, sheets for focused tasks.
- Always provide a way to cancel and undo; confirm only destructive actions.
- Test with VoiceOver, larger text and reduced motion.
