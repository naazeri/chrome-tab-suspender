// The tools in the order of the popup's side bar. How to add one: see CLAUDE.md.
// id is also the folder name; icon is the inside of a 24x24 line-drawn SVG.
export const TOOLS = [
  {
    id: 'suspend',
    title: 'Suspend tabs',
    icon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    hasOptions: true,
  },
  {
    id: 'export',
    title: 'Export tabs',
    icon: '<path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M4.5 16v2.5a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5V16"/>',
  },
];
