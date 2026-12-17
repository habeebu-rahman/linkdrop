LINKDROP — updated UI
=====================
Replace these files in your project:
  app/page.tsx       (new UI + your links config at the top)
  app/linkdrop.css   (new styles)
  lib/sheets.ts      (unchanged)

The old globals.css.additions.txt is NOT needed any more —
the sync/refresh styles are now inside linkdrop.css.

Set your links in app/page.tsx (top of the file):
  SOCIAL_LINKS.instagram / whatsapp / portfolio
  PROFILE.name / handle / tagline / initials
