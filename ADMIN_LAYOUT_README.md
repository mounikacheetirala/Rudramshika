# Admin layout

Every `/admin/*` page now renders inside one shared shell (`src/components/AdminShell.tsx`,
styles in `src/styles/admin-shell.css`):

* Left: sidebar with the Rudraamshika Admin Portal brand and the grouped menu
  (Overview, Store operations, Merchandising & logistics). The open page is highlighted.
* Top: dark title bar showing the open page's name, with My Profile and Logout.
* Right: the page chosen in the sidebar. Its left and right space is one `clamp()` value (`--adm-pad`).
* Tablet / phone (<= 1000px): the sidebar becomes a slide-in drawer opened from the menu button.
* The public navbar is no longer shown on admin pages. Non-admin visitors do not get the admin
  chrome; the page redirects to sign-in as before.

To add a new admin page: add its route in `App.tsx` (any path under `/admin/`) and, if it needs a
menu entry, add one item to `SECTIONS` in `AdminShell.tsx`.
