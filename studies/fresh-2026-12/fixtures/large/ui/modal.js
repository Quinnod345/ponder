// rev 0aafd9a0
// A small message dialog shared by every page.

export function openDialog(message) {
  const backdrop = document.createElement('div');
  backdrop.className = 'backdrop';
  const dialog = document.createElement('div');
  dialog.className = 'dialog';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'Message');

  const text = document.createElement('p');
  text.textContent = message;
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close';
  close.addEventListener('click', () => backdrop.remove());

  dialog.append(text, close);
  backdrop.append(dialog);
  document.body.append(backdrop);
}
// rev e62985c2
