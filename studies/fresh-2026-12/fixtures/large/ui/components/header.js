// rev 69beaeed
const LINKS = [
  ['index.html', 'Home'],
  ['search.html', 'Search'],
  ['account.html', 'Your loans'],
  ['events.html', "What's on"],
];

export function renderHeader(root) {
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Main');
  const home = document.createElement('a');
  home.href = 'index.html';
  home.className = 'brand';
  home.innerHTML =
    '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20"><path d="M3 4h6v12H3zM11 4h6v12h-6z" fill="currentColor"/></svg> Greenfield Library';
  const list = document.createElement('ul');
  for (const [href, label] of LINKS) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = href;
    a.textContent = label;
    if (location.pathname.endsWith(href)) a.setAttribute('aria-current', 'page');
    li.append(a);
    list.append(li);
  }
  nav.append(home, list);
  root.replaceChildren(nav);
}
// rev 2f6a88d4
