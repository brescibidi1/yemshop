export const workspaceDestinationIcons: Readonly<Record<string, string>> = {
  '/admin': 'home-2',
  '/admin/produits': 'box-minimalistic',
  '/admin/categories': 'folder-2',
  '/admin/promotions': 'tag',
  '/admin/looks': 'gallery-wide',
  '/admin/parametres': 'settings',
  '/admin/compte': 'user-circle',
}

export const workspaceNavigationIcons = [
  ...[...Object.values(workspaceDestinationIcons), 'menu-dots'].flatMap(name => [
    `${name}-linear`, `${name}-bold-duotone`,
  ]),
  'add-circle-linear', 'shop-linear', 'logout-2-linear', 'close-circle-linear', 'alt-arrow-right-linear',
]
