(() => {
  const panel = document.querySelector('#acme-demo');
  const menu = panel.querySelector('select');
  const [play, back, next, reset] = panel.querySelectorAll('button');
  const mouse = panel.querySelectorAll('path');
  const body = panel.querySelector('.acme-body span');
  const clipboard = panel.querySelector('b');
  const output = panel.querySelector('output');
  const sample = 'Hello world!';
  // Each frame records the held buttons, visible text, clipboard and instruction.
  const sequences = [
    [
      ['L', sample, '', 'Hold left and drag over the text.'],
      ['LM', '', sample, 'Keep left down. Press middle to cut the selection.'],
      ['LR', sample, sample, 'Release middle and press right while holding left. The text returns and the clipboard keeps a copy.'],
      ['', sample, sample, 'Release all buttons. Acme calls this copy operation Snarf.']
    ],
    [
      ['L', '', sample, 'Hold left at the insertion point. The clipboard already contains the text.'],
      ['LR', sample, sample, 'Keep left down and press right to paste.'],
      ['LM', '', sample, 'Release right and press middle while holding left. This undoes the paste.'],
      ['', '', sample, 'Release all buttons. The document is empty again.']
    ],
    [
      ['M', 'make', '', 'Hold middle over make. Releasing it now would run the command.'],
      ['MR', 'make', '', 'Press right while holding middle to cancel the command.'],
      ['', 'make', '', 'Release both buttons. The command did not run.']
    ],
    [
      ['R', 'world', '', 'Hold right over the word you want to find.'],
      ['MR', 'world', '', 'Press middle while holding right to cancel the search.'],
      ['', 'world', '', 'Release both buttons. The cursor stays in place.']
    ]
  ];
  let index = 0;
  let timer;
  function render() {
    const frames = sequences[menu.selectedIndex];
    const [held, text, clip, instruction] = frames[index];
    mouse.forEach((key, i) => key.classList.toggle('held', held.includes('LMR'[i])));
    body.textContent = text;
    body.classList.toggle('selected', Boolean(held && text && (held.includes('L') || held.length === 1)));
    clipboard.textContent = clip || 'Empty';
    output.textContent = (index + 1) + ' / ' + frames.length + ' — ' + instruction;
    back.disabled = index === 0;
    next.disabled = index === frames.length - 1;
    if (next.disabled) stop();
    play.textContent = timer ? 'Pause' : next.disabled ? 'Replay' : 'Play';
  }
  function stop() {
    clearInterval(timer);
    timer = undefined;
  }
  function jump(step) {
    stop();
    index = step;
    render();
  }
  play.onclick = () => {
    if (timer) stop();
    else {
      if (next.disabled) index = 0;
      timer = setInterval(() => { index++; render(); }, 3200);
    }
    render();
  };
  back.onclick = () => jump(index - 1);
  next.onclick = () => jump(index + 1);
  reset.onclick = menu.onchange = () => jump(0);
  render();
  panel.hidden = false;
})();
