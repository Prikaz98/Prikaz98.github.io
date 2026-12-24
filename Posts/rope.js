(() => {
  const panel = document.querySelector('#rope-demo');
  const field = panel.querySelector('textarea');
  const slider = panel.querySelector('input');
  const svg = panel.querySelector('svg');
  const output = panel.querySelector('output');
  const capacity = 8;
  let root, text, eventNote;
  const splitLeaves = new Set();

  const leaf = value => ({ value, size: value.length, height: 1 });
  const branch = (left, right) => ({
    left, right, size: left.size + right.size,
    height: 1 + Math.max(left.height, right.height)
  });

  // Restore AVL balance on the path from the edit to the root.
  function balance(left, right) {
    if (!left.size) return right;
    if (!right.size) return left;
    if (left.height === 1 && right.height === 1 && left.size + right.size <= capacity) {
      return leaf(left.value + right.value);
    }
    if (left.height > right.height + 1) {
      eventNote += ' Rotated right.';
      const { left: a, right: b } = left;
      if (a.height >= b.height) return branch(a, branch(b, right));
      return branch(branch(a, b.left), branch(b.right, right));
    }
    if (right.height > left.height + 1) {
      eventNote += ' Rotated left.';
      const { left: a, right: b } = right;
      if (b.height >= a.height) return branch(branch(left, a), b);
      return branch(branch(left, a.left), branch(a.right, b));
    }
    return branch(left, right);
  }

  // An empty replacement deletes one character. Insertions use the same descent.
  function edit(node, index, char) {
    if (node.height === 1) {
      const value = node.value.slice(0, index) + char + node.value.slice(index + (char ? 0 : 1));
      if (value.length <= capacity) return leaf(value);
      const mid = Math.floor(value.length / 2);
      const left = leaf(value.slice(0, mid));
      const right = leaf(value.slice(mid));
      splitLeaves.add(left);
      splitLeaves.add(right);
      eventNote = 'Leaf split into 4 and 5 characters.';
      return branch(left, right);
    }
    const { left, right } = node;
    return index < left.size
      ? balance(edit(left, index, char), right)
      : balance(left, edit(right, index - left.size, char));
  }

  function draw() {
    slider.max = Math.max(0, root.size - 1);
    slider.disabled = !root.size;
    const target = Number(slider.value);
    const path = [];
    let columns = 0;
    function layout(node, depth, offset) {
      const point = { node, y: 32 + depth * 80, offset };
      if (node.height === 1) {
        point.x = 59 + 118 * columns++;
      } else {
        point.left = layout(node.left, depth + 1, offset);
        point.right = layout(node.right, depth + 1, offset + node.left.size);
        point.x = (point.left.x + point.right.x) / 2;
      }
      return point;
    }
    const tree = layout(root, 0, 0);
    svg.replaceChildren();
    svg.setAttribute('width', columns * 118);
    svg.setAttribute('height', root.height * 80 + 16);
    function add(parent, tag, attrs, value = '') {
      const el = document.createElementNS(svg.namespaceURI, tag);
      for (const [key, val] of Object.entries(attrs)) el.setAttribute(key, val);
      el.textContent = value;
      parent.append(el);
      return el;
    }

    let focus = 0;
    function paint(point, active, parentX) {
      const { x, y, node, offset, left, right } = point;
      const state = active ? 'active' : '';
      if (active) path.push(node.size);
      if (left) {
        const next = target < right.offset ? left : right;
        for (const child of [left, right]) {
          const match = active && child === next;
          add(svg, 'path', { d: 'M' + x + ' ' + y + ' L' + child.x + ' ' + child.y,
            class: match ? 'active' : '' });
          paint(child, match, x);
        }
        add(svg, 'circle', { cx: x, cy: y, r: 21, class: state });
        add(svg, 'text', { x, y: y + 5 }, node.size);
      } else {
        if (active) focus = x;
        const g = add(svg, 'g', {});
        if (splitLeaves.has(node)) {
          g.setAttribute('class', 'split');
          g.style.setProperty('--dx', (parentX - x) + 'px');
        }
        add(g, 'rect', { x: x - 52, y: y - 22, width: 104, height: 44, rx: 6, class: state });
        const line = add(g, 'text', { x, y: y + 5 });
        Array.from(node.value || '∅').forEach((ch, i) => {
          add(line, 'tspan', { class: root.size && offset + i === target ? 'hit' : '' },
            ch === '\n' ? '↵' : ch === ' ' ? '·' : ch);
        });
        add(g, 'text', { x, y: y + 44, class: 'count' }, node.size);
      }
    }
    paint(tree, true, tree.x);
    const view = svg.parentElement;
    view.scrollLeft = focus - view.clientWidth / 2;
    const description = root.size
      ? 'Index ' + target + ' (' + JSON.stringify(text[target]) + ') · Counts: ' + path.join(' → ')
      : 'The rope is empty.';
    svg.setAttribute('aria-label', description);
    output.textContent = description + (eventNote ? ' · ' + eventNote : '');
    splitLeaves.clear();
    eventNote = '';
  }

  let start, end;
  field.onbeforeinput = () => {
    start = field.selectionStart;
    end = field.selectionEnd;
  };
  field.oninput = () => {
    const next = field.value;
    if (/[^\x20-\x7e\n]/.test(next)) {
      field.value = text;
      field.setSelectionRange(start, end);
      output.textContent = 'Use ASCII characters for this example.';
      return;
    }
    let pos = 0;
    while (pos < start && pos < next.length && text[pos] === next[pos]) pos++;
    let tail = 0;
    while (tail < text.length - end && tail < next.length - pos &&
           text[text.length - 1 - tail] === next[next.length - 1 - tail]) tail++;
    for (let i = pos; i < text.length - tail; i++) root = edit(root, pos, '');
    for (let i = pos; i < next.length - tail; i++) root = edit(root, i, next[i]);
    text = next;
    slider.max = Math.max(0, text.length - 1);
    slider.value = Math.max(pos, text.length - tail - 1);
    draw();
  };
  function reset() {
    text = field.value = field.defaultValue;
    root = branch(leaf(text.slice(0, 7)), leaf(text.slice(7)));
    slider.max = text.length - 1;
    slider.value = 7;
    draw();
  }
  slider.oninput = draw;
  panel.querySelector('button').onclick = reset;
  panel.hidden = false;
  reset();
})();
