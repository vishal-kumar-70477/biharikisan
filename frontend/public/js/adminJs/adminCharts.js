/* Tiny SVG charts (no library). Exposes window.AdminCharts.{line, donut, bars}. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

  function s(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }
  function root(w, h, label) {
    return s('svg', { viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': label, 'class': 'adm-chart' });
  }
  function niceMax(v) {
    if (!(v > 0)) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(v)));
    var f = v / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }
  function text(parent, x, y, str, anchor, cls) {
    var t = s('text', { x: x, y: y, 'text-anchor': anchor || 'middle', 'class': cls || 'tick' }, parent);
    t.textContent = str;
    return t;
  }

  function frame(svg, W, H, L, R, T, B, max) {
    for (var i = 0; i <= 4; i++) {
      var y = T + (H - T - B) * i / 4;
      s('line', { x1: L, x2: W - R, y1: y, y2: y, 'class': 'grid' }, svg);
      text(svg, L - 8, y + 4, String(Math.round(max * (4 - i) / 4)), 'end');
    }
  }

  // series: [{ name, color, values: [] }]
  function line(el, o) {
    el.textContent = '';
    var W = 420, H = 200, L = 46, R = 20, T = 12, B = 30;
    var svg = root(W, H, o.label || 'Line chart');
    var max = niceMax(Math.max.apply(null, [].concat.apply([], o.series.map(function (x) { return x.values; }))));
    frame(svg, W, H, L, R, T, B, max);
    var n = o.labels.length;
    function px(i) { return L + (W - L - R) * (n === 1 ? 0.5 : i / (n - 1)); }
    function py(v) { return T + (H - T - B) * (1 - v / max); }
    o.labels.forEach(function (lb, i) { text(svg, px(i), H - 9, lb); });
    o.series.forEach(function (sr, index) {
      var pts = sr.values.map(function (v, i) { return px(i) + ',' + py(v); }).join(' ');
      s('polyline', { points: pts, fill: 'none', stroke: sr.color, 'stroke-dasharray': ['none','8 5','2 5'][index], 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
      var lastI = sr.values.length - 1;
      s('circle', { cx: px(lastI), cy: py(sr.values[lastI]), r: 4, fill: sr.color, stroke: '#fff', 'stroke-width': 2 }, svg);
    });
    el.appendChild(svg);
  }

  // segments: [{ label, value, color }]
  function donut(el, o) {
    el.textContent = '';
    var svg = root(170, 170, o.label || 'Donut chart');
    var r = 64, c = 2 * Math.PI * r, total = o.segments.reduce(function (a, b) { return a + b.value; }, 0);
    s('circle', { cx: 85, cy: 85, r: r, fill: 'none', stroke: '#e8f4eb', 'stroke-width': 20 }, svg);
    var offset = 0;
    if (total > 0) {
      o.segments.forEach(function (seg) {
        var len = c * seg.value / total;
        if (len <= 0) return;
        s('circle', {
          cx: 85, cy: 85, r: r, fill: 'none', stroke: seg.color, 'stroke-width': 20,
          'stroke-dasharray': len + ' ' + (c - len), 'stroke-dashoffset': -offset, transform: 'rotate(-90 85 85)'
        }, svg);
        offset += len;
      });
    }
    var count = text(svg, 85, 84, String(total), 'middle', 'center-num');
    if (String(total).length > 5) count.style.fontSize = 160 / String(total).length + 'px';
    text(svg, 85, 111, o.center || 'total', 'middle', 'center-label');
    el.appendChild(svg);
  }

  function bars(el, o) {
    el.textContent = '';
    var W = 420, H = 200, L = 46, R = 20, T = 12, B = 30;
    var svg = root(W, H, o.label || 'Bar chart');
    var max = niceMax(Math.max.apply(null, o.values));
    frame(svg, W, H, L, R, T, B, max);
    var n = o.values.length, slot = (W - L - R) / n, bw = Math.min(40, slot * 0.55);
    o.values.forEach(function (v, i) {
      var h = (H - T - B) * v / max, x = L + slot * i + (slot - bw) / 2;
      s('rect', { x: x, y: T + (H - T - B) - h, width: bw, height: h, rx: 5, fill: o.color || '#17613e' }, svg);
      text(svg, x + bw / 2, H - 9, o.labels[i]);
    });
    el.appendChild(svg);
  }

  window.AdminCharts = { line: line, donut: donut, bars: bars };
})();
