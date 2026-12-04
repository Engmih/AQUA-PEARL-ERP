/* Aqua Pearl Showroom — QR (نفس مولّد النظام) */
/* ===================================================================
   v61.17 — مولّد QR Code مصغّر (byte mode, مستوى تصحيح M, إصدارات 1–10)
   مكتوب هنا بالكامل حتى يظل ملف النظام مستقلًا ويعمل بلا إنترنت.
   =================================================================== */
(function (root) {
  /* --- حقل جالوا GF(256) --- */
  var EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
    for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();
  function gmul(a, b) { return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]]; }

  /* متعددة حدود التوليد لعدد معيّن من رموز التصحيح */
  function rsPoly(n) {
    var p = [1];
    for (var i = 0; i < n; i++) {
      var q = p.slice(); q.push(0);
      for (var j = 0; j < p.length; j++) q[j + 1] ^= gmul(p[j], EXP[i]);
      p = q;
    }
    return p;
  }
  function rsEncode(data, ecLen) {
    var gen = rsPoly(ecLen), res = new Array(ecLen).fill(0);
    for (var i = 0; i < data.length; i++) {
      var f = data[i] ^ res[0];
      res.shift(); res.push(0);
      if (f !== 0) for (var j = 0; j < ecLen; j++) res[j] ^= gmul(gen[j + 1], f);
    }
    return res;
  }

  /* --- جداول الإصدارات (مستوى M فقط) --- */
  /* [ecPerBlock, blocks1, data1, blocks2, data2] */
  var RS_M = [null,
    [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0],
    [24, 2, 43, 0, 0], [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39],
    [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]
  ];
  var ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

  function dataCodewords(v) { var r = RS_M[v]; return r[1] * r[2] + r[3] * r[4]; }
  function capacityBytes(v) {
    var cc = v < 10 ? 8 : 16;
    return Math.floor((dataCodewords(v) * 8 - 4 - cc) / 8);
  }

  /* --- ترميز النص إلى UTF-8 --- */
  function utf8(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i);
        var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
    }
    return out;
  }

  /* --- بناء تيار البيانات النهائى (مع تشابك الكتل) --- */
  function buildCodewords(bytes, v) {
    var bits = [];
    function put(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); }
    put(4, 4);                                   // byte mode
    put(bytes.length, v < 10 ? 8 : 16);
    for (var i = 0; i < bytes.length; i++) put(bytes[i], 8);
    var total = dataCodewords(v) * 8;
    for (i = 0; i < 4 && bits.length < total; i++) bits.push(0);   // terminator
    while (bits.length % 8) bits.push(0);
    var data = [];
    for (i = 0; i < bits.length; i += 8) {
      var b = 0; for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      data.push(b);
    }
    var pad = [0xEC, 0x11], k = 0;
    while (data.length < dataCodewords(v)) data.push(pad[k++ % 2]);

    /* تقسيم إلى كتل ثم تشابك */
    var r = RS_M[v], blocks = [], ecBlocks = [], p = 0;
    function take(n) { var a = data.slice(p, p + n); p += n; return a; }
    for (i = 0; i < r[1]; i++) { var d = take(r[2]); blocks.push(d); ecBlocks.push(rsEncode(d, r[0])); }
    for (i = 0; i < r[3]; i++) { var d2 = take(r[4]); blocks.push(d2); ecBlocks.push(rsEncode(d2, r[0])); }

    var out = [], maxD = Math.max(r[2], r[4] || 0);
    for (i = 0; i < maxD; i++) for (j = 0; j < blocks.length; j++) if (i < blocks[j].length) out.push(blocks[j][i]);
    for (i = 0; i < r[0]; i++) for (j = 0; j < ecBlocks.length; j++) out.push(ecBlocks[j][i]);
    return out;
  }

  /* --- بناء المصفوفة --- */
  function newMatrix(size) {
    var m = [], r = [];
    for (var i = 0; i < size; i++) { m.push(new Int8Array(size).fill(-1)); }
    return m;
  }
  function placeFinder(m, fn, row, col) {
    for (var r = -1; r <= 7; r++) for (var c = -1; c <= 7; c++) {
      var rr = row + r, cc = col + c;
      if (rr < 0 || cc < 0 || rr >= m.length || cc >= m.length) continue;
      var on = (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
               (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
               (r >= 2 && r <= 4 && c >= 2 && c <= 4);
      m[rr][cc] = on ? 1 : 0; fn[rr][cc] = 1;
    }
  }
  function bchFormat(fmt) {
    var d = fmt << 10;
    for (var i = 4; i >= 0; i--) if (d & (1 << (i + 10))) d ^= 0x537 << i;
    return ((fmt << 10) | d) ^ 0x5412;
  }
  function bchVersion(v) {
    var d = v << 12;
    for (var i = 5; i >= 0; i--) if (d & (1 << (i + 12))) d ^= 0x1f25 << i;
    return (v << 12) | d;
  }

  function buildMatrix(v, cw, mask) {
    var size = v * 4 + 17;
    var m = newMatrix(size), fn = [];
    for (var i = 0; i < size; i++) fn.push(new Int8Array(size));

    placeFinder(m, fn, 0, 0); placeFinder(m, fn, 0, size - 7); placeFinder(m, fn, size - 7, 0);

    /* التوقيت */
    for (i = 8; i < size - 8; i++) {
      m[6][i] = (i % 2 === 0) ? 1 : 0; fn[6][i] = 1;
      m[i][6] = (i % 2 === 0) ? 1 : 0; fn[i][6] = 1;
    }
    /* أنماط المحاذاة */
    var al = ALIGN[v];
    for (var a = 0; a < al.length; a++) for (var b = 0; b < al.length; b++) {
      var cr = al[a], cc0 = al[b];
      if ((cr <= 8 && cc0 <= 8) || (cr <= 8 && cc0 >= size - 9) || (cr >= size - 9 && cc0 <= 8)) continue;
      for (var dr = -2; dr <= 2; dr++) for (var dc = -2; dc <= 2; dc++) {
        var on = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
        m[cr + dr][cc0 + dc] = on ? 1 : 0; fn[cr + dr][cc0 + dc] = 1;
      }
    }
    /* الوحدة الداكنة + حجز خانات صيغة المعلومات */
    m[size - 8][8] = 1; fn[size - 8][8] = 1;
    for (i = 0; i <= 8; i++) { if (i !== 6) { fn[8][i] = 1; fn[i][8] = 1; } }
    for (i = 0; i < 8; i++) { fn[8][size - 1 - i] = 1; fn[size - 1 - i][8] = 1; }

    /* معلومات الإصدار (٧ فأعلى) */
    if (v >= 7) {
      var vb = bchVersion(v);
      for (i = 0; i < 18; i++) {
        var bit = (vb >> i) & 1, r1 = Math.floor(i / 3), c1 = size - 11 + (i % 3);
        m[r1][c1] = bit; fn[r1][c1] = 1;
        m[c1][r1] = bit; fn[c1][r1] = 1;
      }
    }

    /* وضع البيانات بنمط الزجزاج */
    var bitIdx = 0, total = cw.length * 8, up = true;
    for (var col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (var t = 0; t < size; t++) {
        var row = up ? (size - 1 - t) : t;
        for (var s = 0; s < 2; s++) {
          var cx = col - s;
          if (fn[row][cx]) continue;
          var bit2 = 0;
          if (bitIdx < total) bit2 = (cw[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
          if (maskFn(mask, row, cx)) bit2 ^= 1;
          m[row][cx] = bit2;
        }
      }
      up = !up;
    }

    /* صيغة المعلومات */
    var f = bchFormat((0 << 3) | mask);     // 0 = مستوى M
    for (i = 0; i < 15; i++) {
      var bt = (f >> i) & 1;
      /* العمود الرأسى يسار أعلى */
      if (i < 6) m[i][8] = bt;
      else if (i < 8) m[i + 1][8] = bt;
      else m[size - 15 + i][8] = bt;
      /* الصف الأفقى أعلى */
      if (i < 8) m[8][size - 1 - i] = bt;
      else if (i === 8) m[8][7] = bt;
      else m[8][14 - i] = bt;
    }
    return m;
  }

  function maskFn(k, i, j) {
    switch (k) {
      case 0: return (i + j) % 2 === 0;
      case 1: return i % 2 === 0;
      case 2: return j % 3 === 0;
      case 3: return (i + j) % 3 === 0;
      case 4: return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0;
      case 5: return ((i * j) % 2) + ((i * j) % 3) === 0;
      case 6: return (((i * j) % 2) + ((i * j) % 3)) % 2 === 0;
      case 7: return (((i + j) % 2) + ((i * j) % 3)) % 2 === 0;
    }
    return false;
  }

  function penalty(m) {
    var n = m.length, p = 0, i, j, k;
    /* قاعدة ١ — خمسة متتالية فأكثر */
    for (i = 0; i < n; i++) {
      for (var dir = 0; dir < 2; dir++) {
        var run = 1, prev = dir ? m[0][i] : m[i][0];
        for (j = 1; j < n; j++) {
          var cur = dir ? m[j][i] : m[i][j];
          if (cur === prev) { run++; } else { if (run >= 5) p += run - 2; run = 1; prev = cur; }
        }
        if (run >= 5) p += run - 2;
      }
    }
    /* قاعدة ٢ — مربعات ٢×٢ */
    for (i = 0; i < n - 1; i++) for (j = 0; j < n - 1; j++) {
      var a = m[i][j];
      if (a === m[i][j + 1] && a === m[i + 1][j] && a === m[i + 1][j + 1]) p += 3;
    }
    /* قاعدة ٣ — نمط ١٠١١١٠١ مع أربع فراغات */
    var P1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], P2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    function match(get, start) {
      var ok1 = true, ok2 = true;
      for (k = 0; k < 11; k++) { var v2 = get(start + k); if (v2 !== P1[k]) ok1 = false; if (v2 !== P2[k]) ok2 = false; }
      return (ok1 ? 1 : 0) + (ok2 ? 1 : 0);
    }
    for (i = 0; i < n; i++) for (j = 0; j + 11 <= n; j++) {
      p += 40 * match(function (x) { return m[i][x]; }, j);
      p += 40 * match(function (x) { return m[x][i]; }, j);
    }
    /* قاعدة ٤ — توازن الأسود والأبيض */
    var dark = 0;
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) if (m[i][j]) dark++;
    var pct = dark * 100 / (n * n);
    p += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return p;
  }

  /* --- الواجهة --- */
  function make(text) {
    var bytes = utf8(String(text));
    var v = 0;
    for (var i = 1; i <= 10; i++) if (bytes.length <= capacityBytes(i)) { v = i; break; }
    if (!v) throw new Error('النص أطول مما يسعه رمز QR هنا');
    var cw = buildCodewords(bytes, v);
    var best = null, bestP = Infinity;
    for (var k = 0; k < 8; k++) {
      var m = buildMatrix(v, cw, k), p = penalty(m);
      if (p < bestP) { bestP = p; best = m; }
    }
    return best;
  }

  /* يرسم الرمز كـ SVG — لا يحتاج canvas ولا صورة خارجية */
  function svg(text, px, quiet) {
    var m = make(text), n = m.length, q = (quiet == null ? 4 : quiet), tot = n + q * 2;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + px + '" height="' + px +
      '" viewBox="0 0 ' + tot + ' ' + tot + '" shape-rendering="crispEdges">' +
      '<rect width="' + tot + '" height="' + tot + '" fill="#ffffff"/><path fill="#0d3b5c" d="';
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++)
      if (m[i][j]) s += 'M' + (j + q) + ' ' + (i + q) + 'h1v1h-1z';
    return s + '"/></svg>';
  }

  root.APQR = { make: make, svg: svg, capacityBytes: capacityBytes };
})(typeof window !== 'undefined' ? window : globalThis);
