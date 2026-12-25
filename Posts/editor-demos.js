function gapDemo(panel) {
  const field = panel.querySelector('textarea');
  const cells = panel.querySelector('.cells');
  const status = panel.querySelector('output');
  let text, gap, start, end;

  function draw(moved, count) {
    const free = field.maxLength - text.length;
    const memory = [...text.slice(0, gap), ...Array(free), ...text.slice(gap)];
    cells.replaceChildren(...memory.map((char, index) => {
      const cell = document.createElement('span');
      cell.textContent = char === '\n' ? '↵' : char === ' ' ? '·' : char || '';
      if (index >= moved && index < moved + count) cell.className = 'moved';
      return cell;
    }));
    status.textContent = 'Bytes copied: ' + count + ' · Free: ' + free;
  }

  function reset() {
    text = field.value = field.defaultValue;
    gap = text.indexOf('\n');
    field.setSelectionRange(gap, gap);
    draw(0, 0);
  }

  field.addEventListener('beforeinput', () => {
    start = field.selectionStart;
    end = field.selectionEnd;
  });
  field.addEventListener('input', () => {
    const next = field.value;
    if (/[^\x20-\x7e\n]/.test(next)) {
      field.value = text;
      field.setSelectionRange(start, end);
      status.textContent = 'Use ASCII characters for this example.';
      return;
    }
    // Find the replaced range. Backspace can start before the old cursor.
    let left = 0;
    while (left < start && left < next.length && text[left] === next[left]) left++;
    let suffix = 0;
    while (suffix < text.length - end && suffix < next.length - left &&
           text[text.length - suffix - 1] === next[next.length - suffix - 1]) suffix++;
    const free = field.maxLength - text.length;
    const moved = left < gap ? left + free : gap;
    const count = free ? Math.abs(left - gap) : 0;
    gap = next.length - suffix;
    text = next;
    draw(moved, count);
  });
  panel.querySelector('button').onclick = reset;
  reset();
  panel.hidden = false;
}

function unicodeDemo(panel) {
  const unit = panel.querySelector('select');
  const [erase, reset] = panel.querySelectorAll('button');
  const bytes = new TextEncoder().encode('🤹🏼‍♂️');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const hex = n => n.toString(16).toUpperCase();
  let length, presses;

  function draw() {
    const data = bytes.slice(0, length);
    let complete = length;
    let text;
    // Only a trailing sequence can be incomplete in a prefix of valid UTF-8.
    while (true) {
      try {
        text = decoder.decode(data.slice(0, complete));
        break;
      } catch {
        complete--;
      }
    }
    const invalid = complete !== length;
    panel.querySelector('.glyph').textContent = (text + (invalid ? '�' : '')) || '∅';
    panel.querySelector('.bytes').textContent = Array.from(data, n => hex(n).padStart(2, '0')).join(' ') || '∅';
    panel.querySelector('.points').textContent = Array.from(text, ch => 'U+' + hex(ch.codePointAt(0))).join(' ') || '∅';
    panel.querySelector('output').textContent = 'Presses: ' + presses + ' · Bytes left: ' + length +
      (invalid ? ' · Invalid UTF-8. � marks the incomplete sequence.' : '');
    erase.disabled = !length;
  }

  erase.onclick = () => {
    length--;
    if (unit.selectedIndex === 1) {
      while ((bytes[length] & 0xc0) === 0x80) length--;
    }
    // The entire sample is one grapheme cluster.
    if (unit.selectedIndex === 2) length = 0;
    presses++;
    draw();
  };
  unit.onchange = reset.onclick = () => {
    length = bytes.length;
    presses = 0;
    draw();
  };
  reset.onclick();
  panel.hidden = false;
}

function wordDemo(panel) {
  const [next, reset] = panel.querySelectorAll('button');
  const rows = [
    ['Vim', 'd', 'w'],
    ['Helix', 'w', 'd'],
    ['Emacs', 'M-d']
  ];
  const messages = [
    'Start at the first letter of red.',
    'Vim waits for a motion. Helix selects the word and space. Emacs removes the word.',
    'Vim and Helix also remove the space. Emacs leaves it before blue.'
  ];
  let step = 0;
  function draw() {
    panel.querySelector('.editors').replaceChildren(...rows.map(([name, ...keys]) => {
      const row = document.createElement('div');
      let line = '<mark>r</mark>ed·blue';
      if (step === 1 && name === 'Helix') line = '<em>red</em><mark>·</mark>blue';
      if (step === 2) line = '<mark>b</mark>lue';
      if (step && name === 'Emacs') line = '<mark>·</mark>blue';
      row.innerHTML = '<b>' + name + '</b><span>' + line + '</span>' +
        keys.map((key, i) => '<kbd>' + (i < step ? '<mark>' + key + '</mark>' : key) + '</kbd>').join('');
      return row;
    }));
    panel.querySelector('output').textContent = messages[step];
    next.disabled = step === 2;
  }
  next.onclick = () => { step++; draw(); };
  reset.onclick = () => { step = 0; draw(); };
  draw();
  panel.hidden = false;
}

gapDemo(document.querySelector('#gap-demo'));
unicodeDemo(document.querySelector('#unicode-demo'));
wordDemo(document.querySelector('#word-demo'));
