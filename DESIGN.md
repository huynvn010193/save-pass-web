# SavePass UI

Keep the existing green palette, SavePass logo, Inter font and Vietnamese labels.

- Primary: green `#267561` with white text. Active navigation: mint `#eaf4ef` with green text. Category labels remain neutral; destructive actions remain red `#b85f54`.
- Light surfaces, thin borders, consistent rounded controls; shadows are reserved for overlays.
- At 1024px and wider: sidebar and password table with inline actions. Below 1024px: password list, three-dot bottom sheet, and bottom navigation for passwords, notes and password generation. Categories and vault settings stay in the drawer.
- Keep the password add action in the list toolbar. Do not restore the removed hero, statistics, favorites or improvement filter, desktop strength column, or reveal action in the bottom sheet.
- Mobile controls target 44px or more; editable fields use at least 16px text. Preserve browser zoom. Respect safe-area insets, dynamic viewport height and reduced-motion preferences. Content and notifications must clear the bottom navigation.
- Preserve existing CRUD, optional usernames, notes/account fields, content-only note copy, generation validation and vault password change handlers.
- PWA install metadata uses the Next.js manifest and Apple icon conventions. Keep the existing green key logo for regular, maskable and Apple icons. The installed app opens `/` in standalone mode. It remains online-only, with no service worker or offline data cache.
