/* The interactive construction of the patākā (Gaṇitakaumudī, chapter 13).

   The patākā arranges the numbers 1 to p^q in columns. Its first row is the
   ābhyāsikī sequence, and the heights of its columns are the sūcī. Each later
   cell is a sum: the kṣepa (a number of the first row) plus a purātanāṅka (a
   number already in the grid), as long as the sum stays below the sādhya (the
   next number of the first row). The purātanāṅkas are taken row by row, from
   left to right. */
(function () {
  const LARGEST_GRID = 500;
  const FIRST_ROW_DELAY = 450; // milliseconds per step
  const PLAY_DELAY = 600;

  // ---- the construction ----

  // The first row: 1, 2, ..., p-1, and then p times the number p-1 places before.
  function abhyasiki(p, q) {
    const sequence = [];
    for (let i = 0; i < (p - 1) * q + 1; i++) {
      sequence.push(i < p - 1 ? i + 1 : p * sequence[i - (p - 1)]);
    }
    return sequence;
  }

  // The column heights: the coefficients of (1 + x + ... + x^(p-1))^q.
  function suci(p, q) {
    let coefficients = [1];
    for (let factor = 0; factor < q; factor++) {
      const product = Array(coefficients.length + p - 1).fill(0);
      coefficients.forEach((coefficient, exponent) => {
        for (let shift = 0; shift < p; shift++) product[exponent + shift] += coefficient;
      });
      coefficients = product;
    }
    return coefficients;
  }

  // The cells whose sum with the kṣepa stays below the sādhya, row by row.
  function puratanankas(ksepa, sadhya, columns) {
    return columns
      .flatMap((values, column) => values.map((value, row) => ({ value, row, column })))
      .filter(cell => cell.value + ksepa < sadhya)
      .sort((a, b) => a.row - b.row || a.column - b.column);
  }

  /* The grid after each step of the construction; a step places one number.
     A step has the columns so far, the number just placed (null for the empty
     grid), and the sum that gave it (null in the first row). */
  function constructionSteps(p, q) {
    const firstRow = abhyasiki(p, q);
    const columns = firstRow.map(() => []);
    const steps = [{ columns: firstRow.map(() => []), placed: null, sum: null }];

    function place(value, column, sum) {
      columns[column].push(value);
      steps.push({ columns: columns.map(values => [...values]), placed: value, sum });
    }

    firstRow.forEach((value, column) => place(value, column, null));

    for (let i = 1; i < firstRow.length - 1; i++) {
      const ksepa = firstRow[i];
      const sadhya = firstRow[i + 1];
      for (const puratananka of puratanankas(ksepa, sadhya, columns)) {
        const column = puratananka.column + (i % (p - 1)) + 1;
        place(puratananka.value + ksepa, column, { puratananka: puratananka.value, ksepa, sadhya });
      }
    }
    return steps;
  }

  // ---- the page ----

  const element = id => document.getElementById(id);

  let construction = null; // { firstRow, columnHeights, steps } of the last build
  let currentStep = 0;
  let timer = null; // set while the steps play on their own

  function cellClass(value, step) {
    const { placed, sum } = step;
    const roles = [];
    if (sum && value === sum.puratananka) roles.push('puratananka');
    if (sum && value === sum.ksepa) roles.push('ksepa');
    if (sum && value === sum.sadhya) roles.push('sadhya');
    if (roles.length > 0) return roles.join(' ');

    if (construction.firstRow.includes(value)) return 'seed';
    return value === placed ? 'new' : 'placed';
  }

  function columnElement(values, height, step) {
    const cells = document.createElement('div');
    cells.className = 'column-cells';
    for (let row = 0; row < height; row++) {
      const cell = document.createElement('div');
      const isFilled = row < values.length;
      cell.className = 'cell ' + (isFilled ? cellClass(values[row], step) : 'empty-slot');
      if (isFilled) cell.textContent = values[row];
      cells.appendChild(cell);
    }

    const column = document.createElement('div');
    column.className = 'column';
    column.appendChild(cells);
    return column;
  }

  function commentaryFor(step) {
    if (step.placed === null) return 'Setting up the grid based on nāracika sequence (sūcī).';
    if (step.sum === null) return 'Adding the Ābhyāsikī sequence.';
    const { puratananka, ksepa, sadhya } = step.sum;
    return `Adding kṣepa (${ksepa}) and purātanāṅka (${puratananka}) to get next value; ` +
      `below sādhya (${sadhya}): ${puratananka} + ${ksepa} = ${step.placed}.`;
  }

  function showStep(stepNumber) {
    currentStep = stepNumber;
    const { steps, columnHeights } = construction;
    const step = steps[currentStep];
    const lastStep = steps.length - 1;

    element('step-slider').max = lastStep;
    element('step-slider').value = currentStep;
    element('previous-button').disabled = currentStep === 0;
    element('next-button').disabled = currentStep === lastStep;
    element('step-info').textContent = `Step ${currentStep} / ${lastStep}`;

    const grid = document.createElement('div');
    grid.className = 'pataka-grid';
    step.columns.forEach((values, i) => grid.appendChild(columnElement(values, columnHeights[i], step)));
    element('grid').replaceChildren(grid);
    element('commentary').textContent = commentaryFor(step);
  }

  function stopPlaying() {
    clearInterval(timer);
    timer = null;
    element('play-button').textContent = '▶ Auto';
  }

  // Shows the steps from the current one to [lastStep], one every [delay] milliseconds.
  function playUntil(lastStep, delay) {
    stopPlaying();
    element('play-button').textContent = '⏹ Stop';
    timer = setInterval(() => {
      if (currentStep < lastStep) showStep(currentStep + 1);
      if (currentStep >= lastStep) stopPlaying();
    }, delay);
  }

  // What is wrong with the numbers in the form, or null when a grid can be built.
  function inputError(p, q) {
    const isInRange = (value, input) => value >= Number(input.min) && value <= Number(input.max);
    const base = element('base');
    const places = element('places');
    if (!isInRange(p, base)) return `p must be between ${base.min} and ${base.max}.`;
    if (!isInRange(q, places)) return `q must be between ${places.min} and ${places.max} (to keep visualization manageable).`;
    if (p ** q > LARGEST_GRID) return `p^q is too large (should be at most ${LARGEST_GRID}). Try smaller p or q.`;
    return null;
  }

  function showError(message) {
    const text = document.createElement('p');
    text.className = 'error-msg';
    text.textContent = message;
    const box = document.createElement('div');
    box.className = 'empty-state';
    box.appendChild(text);
    element('grid').replaceChildren(box);
  }

  function showConstructionControls(isShown) {
    for (const id of ['step-controls', 'legend', 'commentary']) element(id).hidden = !isShown;
  }

  function build() {
    stopPlaying();
    const p = parseInt(element('base').value, 10);
    const q = parseInt(element('places').value, 10);
    const error = inputError(p, q);
    showConstructionControls(error === null);
    if (error !== null) {
      showError(error);
      return;
    }

    construction = {
      firstRow: abhyasiki(p, q),
      columnHeights: suci(p, q),
      steps: constructionSteps(p, q),
    };
    showStep(0);
    playUntil(construction.firstRow.length, FIRST_ROW_DELAY);
  }

  // Moves to a step the visitor asked for, which also stops the play.
  function goToStep(stepNumber) {
    stopPlaying();
    showStep(stepNumber);
  }

  element('build-button').addEventListener('click', build);
  element('previous-button').addEventListener('click', () => goToStep(currentStep - 1));
  element('next-button').addEventListener('click', () => goToStep(currentStep + 1));
  element('step-slider').addEventListener('input', event => goToStep(Number(event.target.value)));
  element('play-button').addEventListener('click', () => {
    if (timer !== null) stopPlaying();
    else playUntil(construction.steps.length - 1, PLAY_DELAY);
  });
})();
