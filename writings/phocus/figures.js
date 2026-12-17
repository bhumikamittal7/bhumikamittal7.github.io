/* The two figures of the article, both about Burgers' equation
   u_t + (u²/2)_x = 0, solved by finite differences.
   Figure 1: two schemes on a coarse grid against a fine reference solution.
   Figure 2: the ranges that Phocus and the standard analysis prove, and the
   ranges that random runs reach. A small reimplementation, not Phocus itself. */

// ---- the equation ----

const flux = u => 0.5 * u * u;

// The wave at the start: a bump on 0 < x < 15, flat everywhere else.
const startingWave = x => (x > 0 && x < 15.01 ? -0.015 * x * (x - 15) : 0);

/* One step of a scheme at one grid point, from its neighbours' values.
   Lax-Friedrichs averages the neighbours; leapfrog starts from the point's own
   value two steps ago, so its first step has to be a Lax-Friedrichs step. */
const laxFriedrichs = (left, right, dt, dx) =>
  0.5 * (right + left) - dt / (2 * dx) * (flux(right) - flux(left));
const leapfrog = (left, right, beforeLast, dt, dx) =>
  beforeLast - dt / dx * (flux(right) - flux(left));

// ---- figure 1: the schemes ----

// The flux between two cells from the exact solution of the jump between them (Godunov's method).
function godunovFlux(left, right) {
  if (left <= right) {
    if (left > 0) return flux(left);
    return right < 0 ? flux(right) : 0;
  }
  return left + right > 0 ? flux(left) : flux(right);
}

/* A solution that advances with step(). [scheme] is 'laxFriedrichs',
   'leapfrog' or 'godunov'. The two end points keep their values. */
function createSolution(pointCount, dx, dt, scheme) {
  const solution = {
    dx,
    time: 0,
    values: Float64Array.from({ length: pointCount }, (_, i) => startingWave(i * dx)),
    step,
  };
  let beforeLast = null;

  function nextValue(values, i) {
    const left = values[i - 1];
    const right = values[i + 1];
    if (scheme === 'godunov') {
      return values[i] - dt / dx * (godunovFlux(values[i], right) - godunovFlux(left, values[i]));
    }
    if (scheme === 'leapfrog' && beforeLast) return leapfrog(left, right, beforeLast[i], dt, dx);
    return laxFriedrichs(left, right, dt, dx);
  }

  function step() {
    const { values } = solution;
    const isEnd = i => i === 0 || i === pointCount - 1;
    solution.values = values.map((value, i) => (isEnd(i) ? value : nextValue(values, i)));
    beforeLast = values;
    solution.time += dt;
  }

  return solution;
}

// ---- figure 2: the analyses ----

const POINT_COUNT = 20;
const DX = 2;
const DT = 1;
const STEP_COUNT = 25;
const START_UNCERTAINTY = 0.05; // each inner point starts within this distance of the wave
const SPEED_LIMIT = DX / DT; // the CFL condition: every |u| stays below this

/* An affine form: center + Σ coefficients[s] · s, where each symbol s is an
   unknown number from -1 to 1. Forms that share symbols move together. */
const affineForm = (center, coefficients = {}) => ({ center, coefficients });

let symbolCount = 0;
const freshSymbol = () => ++symbolCount;
const unknownWithin = radius => affineForm(0, { [freshSymbol()]: radius });

function radiusOf(form) {
  return Object.values(form.coefficients).reduce((sum, coefficient) => sum + Math.abs(coefficient), 0);
}

function rangeOf(form) {
  const radius = radiusOf(form);
  return [form.center - radius, form.center + radius];
}

function scale(form, factor) {
  const coefficients = {};
  for (const symbol in form.coefficients) coefficients[symbol] = form.coefficients[symbol] * factor;
  return affineForm(form.center * factor, coefficients);
}

function add(form, other) {
  const coefficients = { ...form.coefficients };
  for (const symbol in other.coefficients) {
    coefficients[symbol] = (coefficients[symbol] || 0) + other.coefficients[symbol];
  }
  return affineForm(form.center + other.center, coefficients);
}

// The product is not affine; a fresh symbol covers the part that is left out.
function multiply(form, other) {
  const linearPart = add(
    scale(affineForm(0, form.coefficients), other.center),
    scale(affineForm(0, other.coefficients), form.center),
  );
  const product = affineForm(form.center * other.center, linearPart.coefficients);
  const remainder = radiusOf(form) * radiusOf(other);
  return remainder > 0 ? add(product, unknownWithin(remainder)) : product;
}

// What an analysis knows about one grid point: a form, and the range proved so far.
function knownValue(form, least = -Infinity, greatest = Infinity) {
  const [formLeast, formGreatest] = rangeOf(form);
  return { form, least: Math.max(least, formLeast), greatest: Math.min(greatest, formGreatest) };
}

// The exact range of a·u + b·flux(u) for u in [least, greatest].
function rangeOfQuadratic(a, b, [least, greatest]) {
  const valueAt = u => a * u + b * flux(u);
  const candidates = [valueAt(least), valueAt(greatest)];
  const turningPoint = -a / b;
  if (b !== 0 && turningPoint > least && turningPoint < greatest) candidates.push(valueAt(turningPoint));
  return [Math.min(...candidates), Math.max(...candidates)];
}

/* The update z = average·(right + left) + fluxWeight·(flux(right) - flux(left)),
   bounded as a whole: a plane fitted to samples of the surface, the farthest
   the surface strays from that plane, and the exact range of z. */
function boundUpdate(average, fluxWeight, rightRange, leftRange) {
  const SAMPLES_PER_SIDE = 12;
  const middle = ([least, greatest]) => (least + greatest) / 2;
  const sampleOf = ([least, greatest], i) => least + (greatest - least) * i / (SAMPLES_PER_SIDE - 1);
  const rightMiddle = middle(rightRange);
  const leftMiddle = middle(leftRange);

  // least squares; the samples form a grid, so the two slopes are independent
  let rightSquares = 0, leftSquares = 0, rightProducts = 0, leftProducts = 0, total = 0;
  for (let i = 0; i < SAMPLES_PER_SIDE; i++) {
    for (let j = 0; j < SAMPLES_PER_SIDE; j++) {
      const right = sampleOf(rightRange, i);
      const left = sampleOf(leftRange, j);
      const height = average * (right + left) + fluxWeight * (flux(right) - flux(left));
      rightSquares += (right - rightMiddle) ** 2;
      leftSquares += (left - leftMiddle) ** 2;
      rightProducts += (right - rightMiddle) * height;
      leftProducts += (left - leftMiddle) * height;
      total += height;
    }
  }
  const rightSlope = rightSquares > 0 ? rightProducts / rightSquares : 0;
  const leftSlope = leftSquares > 0 ? leftProducts / leftSquares : 0;
  const offset = total / SAMPLES_PER_SIDE ** 2 - rightSlope * rightMiddle - leftSlope * leftMiddle;

  const rightGap = rangeOfQuadratic(rightSlope - average, -fluxWeight, rightRange);
  const leftGap = rangeOfQuadratic(leftSlope - average, fluxWeight, leftRange);
  const strayDistance = Math.max(
    Math.abs(rightGap[1] + leftGap[1] + offset),
    Math.abs(rightGap[0] + leftGap[0] + offset),
  );

  const rightPart = rangeOfQuadratic(average, fluxWeight, rightRange);
  const leftPart = rangeOfQuadratic(average, -fluxWeight, leftRange);
  const range = [rightPart[0] + leftPart[0], rightPart[1] + leftPart[1]];
  return { rightSlope, leftSlope, offset, strayDistance, range };
}

/* One update of one grid point, for each analysis. [beforeLast] is the point's
   value two steps ago, or null in the first step (see leapfrog above). */
const updates = {
  // loses precision at every operation
  standard(left, right, beforeLast) {
    const average = beforeLast ? 0 : 0.5;
    const fluxWeight = beforeLast ? -DT / DX : -DT / (2 * DX);
    const neighbours = scale(add(right.form, left.form), average);
    const rightFlux = scale(multiply(right.form, right.form), 0.5);
    const leftFlux = scale(multiply(left.form, left.form), -0.5);
    const change = add(neighbours, scale(add(rightFlux, leftFlux), fluxWeight));
    return knownValue(beforeLast ? add(change, beforeLast.form) : change);
  },

  // loses precision once per update
  phocus(left, right, beforeLast) {
    const average = beforeLast ? 0 : 0.5;
    const fluxWeight = beforeLast ? -DT / DX : -DT / (2 * DX);
    const { rightSlope, leftSlope, offset, strayDistance, range } =
      boundUpdate(average, fluxWeight, [right.least, right.greatest], [left.least, left.greatest]);

    const plane = add(add(scale(right.form, rightSlope), scale(left.form, leftSlope)), affineForm(offset));
    const change = strayDistance > 0 ? add(plane, unknownWithin(strayDistance)) : plane;
    if (!beforeLast) return knownValue(change, range[0], range[1]);
    return knownValue(add(change, beforeLast.form), range[0] + beforeLast.least, range[1] + beforeLast.greatest);
  },
};

const isEndPoint = i => i === 0 || i === POINT_COUNT - 1;

/* Runs an analysis ('standard' or 'phocus') for all steps. Returns the proved
   [least, greatest] of every point after every step, and the first step after
   which the speed limit is no longer proved (null when it always is). */
function analyse(analysisName) {
  symbolCount = 0;
  let beforeLast = null;
  let current = Array.from({ length: POINT_COUNT }, (_, i) => {
    const start = affineForm(startingWave(i * DX));
    return knownValue(isEndPoint(i) ? start : add(start, unknownWithin(START_UNCERTAINTY)));
  });

  const rangesOf = points => points.map(({ least, greatest }) => [least, greatest]);
  const isWithinSpeedLimit = ([least, greatest]) => !(Math.max(Math.abs(least), Math.abs(greatest)) > SPEED_LIMIT);
  const history = [rangesOf(current)];
  let proofLostAt = null;

  for (let step = 1; step <= STEP_COUNT; step++) {
    const next = current.map((point, i) =>
      (isEndPoint(i) ? point : updates[analysisName](current[i - 1], current[i + 1], beforeLast && beforeLast[i])));
    beforeLast = current;
    current = next;

    const ranges = rangesOf(current);
    history.push(ranges);
    if (proofLostAt === null && !ranges.every(isWithinSpeedLimit)) proofLostAt = step;
  }
  return { history, proofLostAt };
}

// The [least, greatest] of every point after every step, over [runCount] runs from random starts.
function rangesOfRandomRuns(runCount) {
  const history = Array.from({ length: STEP_COUNT + 1 }, () =>
    Array.from({ length: POINT_COUNT }, () => [Infinity, -Infinity]));

  function record(values, step) {
    values.forEach((value, i) => {
      const range = history[step][i];
      range[0] = Math.min(range[0], value);
      range[1] = Math.max(range[1], value);
    });
  }

  for (let runNumber = 0; runNumber < runCount; runNumber++) {
    let beforeLast = null;
    let current = Array.from({ length: POINT_COUNT }, (_, i) =>
      startingWave(i * DX) + (isEndPoint(i) ? 0 : (2 * Math.random() - 1) * START_UNCERTAINTY));
    record(current, 0);

    for (let step = 1; step <= STEP_COUNT; step++) {
      const next = current.map((value, i) => {
        if (isEndPoint(i)) return value;
        const left = current[i - 1];
        const right = current[i + 1];
        return beforeLast ? leapfrog(left, right, beforeLast[i], DT, DX) : laxFriedrichs(left, right, DT, DX);
      });
      beforeLast = current;
      current = next;
      record(current, step);
    }
  }
  return history;
}

// ---- drawing ----

const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// A custom property of the article's stylesheet, such as a colour.
function styleValue(name) {
  return getComputedStyle(document.querySelector('.phocus-article')).getPropertyValue(name).trim();
}

/* Calls [advance] every [delay] milliseconds and [draw] on every frame, while
   the canvas is on screen. With reduced motion, only draws.
   [draw] gets the 2D context and the width and height in CSS pixels. */
function animate(canvas, delay, advance, draw) {
  const context = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  new ResizeObserver(() => {
    const pixelRatio = Math.min(2, devicePixelRatio || 1);
    ({ width, height } = canvas.getBoundingClientRect());
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }).observe(canvas);

  let isOnScreen = false;
  new IntersectionObserver(entries => { isOnScreen = entries.at(-1).isIntersecting; }).observe(canvas);

  let lastAdvance = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!isOnScreen || width === 0) return;
    if (!prefersReducedMotion && now - lastAdvance > delay) {
      lastAdvance = now;
      advance();
    }
    draw(context, width, height);
  }
  requestAnimationFrame(frame);
}

// Maps x from [0, xMax] and y from [yLeast, yGreatest] into the canvas, inside [padding].
function createAxes(width, height, padding, xMax, yLeast, yGreatest) {
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  return {
    x: value => padding.left + plotWidth * value / xMax,
    y: value => padding.top + plotHeight * (1 - (value - yLeast) / (yGreatest - yLeast)),
  };
}

const clamp = (value, least, greatest) => Math.max(least, Math.min(greatest, value));

function strokeLine(context, points, color, lineWidth, dash = []) {
  context.save();
  context.strokeStyle = color;
  context.lineWidth = lineWidth;
  context.setLineDash(dash);
  context.beginPath();
  points.forEach(([x, y]) => context.lineTo(x, y));
  context.stroke();
  context.restore();
}

function clear(context, width, height) {
  context.fillStyle = styleValue('--surface');
  context.fillRect(0, 0, width, height);
}

function drawText(context, text, x, y, { color, size, align }) {
  context.fillStyle = color;
  context.font = `${size}px ${styleValue('--sans')}`;
  context.textAlign = align;
  context.fillText(text, x, y);
}

function setUpSchemesFigure() {
  const LENGTH = 40;
  const COARSE_DT = 0.55;
  const REFERENCE_STEPS = 11; // reference steps in one coarse step
  const END_TIME = 26;
  const PAUSE = 14; // advances to wait before starting over

  let reference, first, second;
  let pauseLeft = 0;

  function restart() {
    reference = createSolution(401, 0.1, 0.05, 'godunov');
    first = createSolution(41, 1, COARSE_DT, 'laxFriedrichs');
    second = createSolution(41, 1, COARSE_DT, 'leapfrog');
  }

  function stepAll() {
    first.step();
    second.step();
    for (let i = 0; i < REFERENCE_STEPS; i++) reference.step();
  }

  function advance() {
    if (pauseLeft > 0) {
      pauseLeft--;
      return;
    }
    stepAll();
    if (first.time > END_TIME) {
      pauseLeft = PAUSE;
      restart();
    }
  }

  function draw(context, width, height) {
    const padding = { left: 12, right: 12, top: 16, bottom: 16 };
    const axes = createAxes(width, height, padding, LENGTH, -0.35, 1.3);
    const pointsOf = ({ values, dx }) =>
      Array.from(values, (value, i) => [axes.x(i * dx), axes.y(clamp(value, -1, 1.5))]);

    clear(context, width, height);
    strokeLine(context, [[axes.x(0), axes.y(0)], [axes.x(LENGTH), axes.y(0)]], styleValue('--line'), 1);
    strokeLine(context, pointsOf(reference), styleValue('--ink-3'), 1.3, [4, 4]);
    strokeLine(context, pointsOf(first), styleValue('--lf'), 2);
    strokeLine(context, pointsOf(second), styleValue('--lp'), 2);
    drawText(context, `t = ${first.time.toFixed(1)}`, width - 14, height - 8,
      { color: styleValue('--ink-3'), size: 12, align: 'right' });
  }

  restart();
  if (prefersReducedMotion) {
    for (let i = 0; i < 30; i++) stepAll();
  }
  animate(document.getElementById('fig1'), 110, advance, draw);
}

function setUpAnalysesFigure() {
  const PAUSE = 8; // advances to wait before starting over
  const Y_LEAST = -1.1;
  const Y_GREATEST = 2.6;

  const phocus = analyse('phocus');
  const standard = analyse('standard');
  const randomRuns = rangesOfRandomRuns(1200);
  let step = prefersReducedMotion ? STEP_COUNT : 0;
  let pauseLeft = 0;

  function advance() {
    if (pauseLeft > 0) {
      pauseLeft--;
    } else if (step < STEP_COUNT) {
      step++;
    } else {
      pauseLeft = PAUSE;
      step = 0;
    }
  }

  function drawHatching(context, width, height, color) {
    context.strokeStyle = color;
    context.globalAlpha = 0.45;
    context.lineWidth = 1;
    context.beginPath();
    for (let x = -height; x < width; x += 8) {
      context.moveTo(x, 0);
      context.lineTo(x + height, height);
    }
    context.stroke();
  }

  // The area between the least and greatest value of every point.
  function drawBand(context, width, height, axes, ranges, { fill, stroke, isHatched }) {
    const yOf = value => axes.y(clamp(value, Y_LEAST - 1, Y_GREATEST + 1));
    const band = new Path2D();
    ranges.forEach(([, greatest], i) => band.lineTo(axes.x(i), yOf(greatest)));
    ranges.map(([least], i) => [axes.x(i), yOf(least)]).reverse().forEach(([x, y]) => band.lineTo(x, y));
    band.closePath();

    context.save();
    context.clip(band);
    context.fillStyle = fill;
    context.fillRect(0, 0, width, height);
    if (isHatched) drawHatching(context, width, height, stroke);
    context.restore();

    context.strokeStyle = stroke;
    context.lineWidth = 1.6;
    context.stroke(band);
  }

  function draw(context, width, height) {
    const padding = { left: 40, right: 12, top: 16, bottom: 20 };
    const axes = createAxes(width, height, padding, POINT_COUNT - 1, Y_LEAST, Y_GREATEST);
    const right = width - padding.right;

    clear(context, width, height);
    for (const value of [0, 1, 2]) {
      strokeLine(context, [[padding.left, axes.y(value)], [right, axes.y(value)]], styleValue('--line'), 1);
      drawText(context, value, padding.left - 6, axes.y(value) + 4, { color: styleValue('--ink-3'), size: 11, align: 'right' });
    }

    const limitY = axes.y(SPEED_LIMIT);
    strokeLine(context, [[padding.left, limitY], [right, limitY]], styleValue('--ink-2'), 1, [5, 4]);
    drawText(context, 'speed limit', padding.left + 6, limitY - 5, { color: styleValue('--ink-2'), size: 11, align: 'left' });

    context.save();
    context.beginPath();
    context.rect(padding.left, padding.top, right - padding.left, height - padding.top - padding.bottom);
    context.clip();
    drawBand(context, width, height, axes, standard.history[step],
      { fill: styleValue('--naive-soft'), stroke: styleValue('--naive'), isHatched: true });
    drawBand(context, width, height, axes, phocus.history[step],
      { fill: styleValue('--phocus-soft'), stroke: styleValue('--phocus'), isHatched: false });
    randomRuns[step].forEach(([least, greatest], i) =>
      strokeLine(context, [[axes.x(i), axes.y(least)], [axes.x(i), axes.y(greatest)]], styleValue('--ink-2'), 2));
    context.restore();

    const isProofLost = standard.proofLostAt !== null && step >= standard.proofLostAt;
    drawText(context, `step ${step} of ${STEP_COUNT}${isProofLost ? ' · standard analysis: proof lost' : ''}`, width - 14, height - 8,
      { color: styleValue(isProofLost ? '--naive' : '--ink-3'), size: 11, align: 'right' });
  }

  animate(document.getElementById('fig2'), 380, advance, draw);
}

setUpSchemesFigure();
setUpAnalysesFigure();
