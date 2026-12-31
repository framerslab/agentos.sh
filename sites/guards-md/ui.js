// Keep the buttons in place. Enter and Space already click a focused button.
export function bindTabs(buttons, attribute, onSelect) {
  const select = (value, focus = false, chosen = false) => {
    const active = buttons.find(button => button.getAttribute(attribute) === value);
    if (!active || active.hidden) return;
    for (const button of buttons) {
      button.setAttribute('aria-selected', String(button === active));
      button.setAttribute('tabindex', button === active ? '0' : '-1');
    }
    onSelect(value, active, chosen);
    if (focus) {
      active.focus({ preventScroll: true });
      active.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    }
  };
  for (const button of buttons) {
    button.addEventListener('click', () => select(button.getAttribute(attribute), false, true));
    button.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const visible = buttons.filter(tab => !tab.hidden);
      const index = visible.indexOf(button);
      let next;
      switch (event.key) {
        case 'ArrowRight': next = (index + 1) % visible.length; break;
        case 'ArrowLeft': next = (index + visible.length - 1) % visible.length; break;
        case 'Home': next = 0; break;
        case 'End': next = visible.length - 1; break;
        default: return;
      }
      event.preventDefault();
      select(visible[next].getAttribute(attribute), true, true);
    });
  }
  return select;
}

// Keep the command, note and example together when the reader chooses a place to install.
export function initCommandTabs(track) {
  const buttons = Array.from(document.querySelectorAll('[data-init-cmd]'));
  const command = document.getElementById('init-cmd-text');
  if (!buttons.length || !command) return;
  const choose = bindTabs(buttons, 'data-pm', (manager, button, chosen) => {
    command.setAttribute('aria-labelledby', button.id);
    command.textContent = button.getAttribute('data-init-cmd');
    document.querySelectorAll('[data-for]').forEach(part => {
      part.hidden = part.getAttribute('data-for') !== manager;
    });
    if (!chosen) return;
    try {
      localStorage.setItem('guards-place', manager);
    } catch {}
    track('guards_cli_tab_selected', { manager });
  });
  try {
    const place = new URLSearchParams(window.location.search).get('for') || localStorage.getItem('guards-place');
    if (place) choose(place);
  } catch {}
}
