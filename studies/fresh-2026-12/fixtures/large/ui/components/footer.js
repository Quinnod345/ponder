// rev fb36affc
export function renderFooter(root) {
  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  const p = document.createElement('p');
  p.textContent = `© ${new Date().getFullYear()} Greenfield Library. Opening hours and branches are on each branch page.`;
  footer.append(p);
  root.replaceChildren(footer);
}
// rev 3b4f9c32
