(() => {
  const panel = document.querySelector('#piece-demo');
  const field = panel.querySelector('textarea');
  const [undo, redo, reset] = panel.querySelectorAll('button');
  const buffers = panel.querySelectorAll('.buffer');
  const rows = panel.querySelector('tbody');
  const status = panel.querySelector('output');
  const sources = [field.defaultValue, ''];
  const past = [], future = [];
  let pieces, text, start, end;

  // Clip the piece list to a half-open range of document offsets.
  function range(from, to) {
    const result = [];
    let pos = 0;
    for (const piece of pieces) {
      const left = Math.max(pos, from);
      const right = Math.min(pos + piece.length, to);
      if (left < right) {
        result.push({ source: piece.source, start: piece.start + left - pos, length: right - left });
      }
      pos += piece.length;
    }
    return result;
  }

  function replace(from, to, value) {
    const next = range(0, from);
    if (value) {
      next.push({ source: 1, start: sources[1].length, length: value.length });
      sources[1] += value;
    }
    next.push(...range(to, text.length));
    // Coalesce adjacent slices only when their source offsets are consecutive.
    pieces = [];
    for (const piece of next) {
      const prev = pieces.at(-1);
      if (prev && prev.source === piece.source && prev.start + prev.length === piece.start) {
        prev.length += piece.length;
      } else pieces.push(piece);
    }
  }

  function display(el, value, index) {
    const visible = value.replaceAll('\n', '↵').replaceAll(' ', '·');
    el.textContent = visible || '∅';
    if (index >= 0 && index < value.length) {
      const mark = document.createElement('mark');
      mark.textContent = visible[index];
      el.replaceChildren(visible.slice(0, index), mark, visible.slice(index + 1));
      if (el.classList.contains('buffer')) {
        el.scrollTop = mark.getBoundingClientRect().top - el.getBoundingClientRect().top +
          el.scrollTop - el.clientHeight / 2;
      }
    } else el.scrollTop = el.scrollHeight;
  }

  function trace(cursor = field.selectionStart) {
    const pos = Math.min(cursor, text.length - 1);
    let offset = 0, source = -1, index = -1;
    pieces.forEach((piece, i) => {
      const row = rows.rows[i];
      const local = pos - offset;
      const active = local >= 0 && local < piece.length;
      row.classList.toggle('current', active);
      display(row.cells[3], text.slice(offset, offset + piece.length), local);
      if (active) {
        source = piece.source;
        index = piece.start + local;
      }
      offset += piece.length;
    });
    buffers.forEach((el, i) => display(el, sources[i], source === i ? index : -1));
    status.textContent = source < 0 ? 'No pieces. Both buffers are still available.' :
      'Document offset ' + pos + ' → ' + (source ? 'add' : 'original') + ' buffer offset ' + index;
  }

  function draw(cursor, animate = false, highlight = cursor) {
    text = pieces.map(p => sources[p.source].slice(p.start, p.start + p.length)).join('');
    if (field.value !== text) field.value = text;
    field.setSelectionRange(cursor, cursor);
    rows.replaceChildren();
    let pos = 0;
    for (const piece of pieces) {
      const row = rows.insertRow();
      row.className = piece.source ? 'added' : 'original';
      if (animate && pos <= cursor && pos + piece.length >= cursor - 1) row.classList.add('split');
      for (const value of [piece.source ? 'Add' : 'Original', piece.start, piece.length, '']) {
        row.insertCell().textContent = value;
      }
      pos += piece.length;
    }
    undo.disabled = !past.length;
    redo.disabled = !future.length;
    trace(highlight);
  }

  function restore(stack, other) {
    if (!stack.length) return;
    other.push({ pieces, cursor: field.selectionStart });
    const state = stack.pop();
    pieces = state.pieces;
    draw(state.cursor);
  }
  undo.onclick = () => restore(past, future);
  redo.onclick = () => restore(future, past);
  reset.onclick = () => {
    sources[1] = '';
    pieces = [{ source: 0, start: 0, length: sources[0].length }];
    past.length = future.length = 0;
    draw(5);
  };

  field.onkeydown = e => {
    if (!(e.metaKey || e.ctrlKey)) return;
    const key = e.key.toLowerCase();
    if (key === 'z' || key === 'y') {
      e.preventDefault();
      if (key === 'y' || e.shiftKey) redo.click();
      else undo.click();
    }
  };
  field.onbeforeinput = e => {
    if (e.inputType === 'historyUndo' || e.inputType === 'historyRedo') {
      e.preventDefault();
      (e.inputType === 'historyUndo' ? undo : redo).click();
      return;
    }
    start = field.selectionStart;
    end = field.selectionEnd;
  };
  field.oninput = () => {
    const next = field.value;
    if (/[^\x20-\x7e\n]/.test(next)) {
      field.value = text;
      field.setSelectionRange(start, end);
      status.textContent = 'Use ASCII characters for this example.';
      return;
    }
    let left = 0, tail = 0;
    while (left < start && left < next.length && text[left] === next[left]) left++;
    while (tail < text.length - end && tail < next.length - left &&
           text.at(-1 - tail) === next.at(-1 - tail)) tail++;
    past.push({ pieces, cursor: start });
    future.length = 0;
    const count = pieces.length;
    replace(left, text.length - tail, next.slice(left, next.length - tail));
    const inserted = next.length - tail > left;
    draw(field.selectionStart, pieces.length > count, inserted ? next.length - tail - 1 : left);
  };
  field.onclick = field.onselect = () => trace();
  field.onkeyup = e => {
    if (/^(Arrow|Home|End|Page)/.test(e.key)) trace();
  };
  panel.hidden = false;
  reset.onclick();
})();
