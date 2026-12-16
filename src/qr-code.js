/**
 * Eigenständiger, standardkonformer QR-Code-Generator (ISO/IEC 18004)
 * im Byte-Modus (UTF-8) mit Fehlerkorrektur-Level M (Version 1–10).
 * Erzeugt scharfes, direkt scanbares SVG ohne externe Abhängigkeiten.
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  /* ===== GF(256) Arithmetik für Reed-Solomon ===== */
  const EXP_TABLE = new Uint8Array(512);
  const LOG_TABLE = new Uint8Array(256);
  (function initGalois() {
    let x = 1;
    for (let i = 0; i < 255; i += 1) {
      EXP_TABLE[i] = x;
      LOG_TABLE[x] = i;
      x <<= 1;
      if (x & 0x100) {
        x ^= 0x11d;
      }
    }
    for (let i = 255; i < 512; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP_TABLE[LOG_TABLE[a] + LOG_TABLE[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i += 1) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP_TABLE[i];
      for (let j = 0; j < poly.length; j += 1) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeRemainder(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const reg = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i += 1) {
      const factor = data[i] ^ reg[0];
      for (let j = 0; j < ecCount - 1; j += 1) {
        reg[j] = reg[j + 1];
      }
      reg[ecCount - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecCount; j += 1) {
          reg[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return reg;
  }

  /* ===== Versionstabellen für Error Correction Level M (Version 1–10) =====
   * [totalCodewords, ecPerBlock, blocksG1, dataG1, blocksG2, dataG2, alignmentCoords]
   */
  const VERSION_TABLE_M = {
    1: [26, 10, 1, 16, 0, 0, []],
    2: [44, 16, 1, 28, 0, 0, [6, 18]],
    3: [70, 26, 1, 44, 0, 0, [6, 22]],
    4: [100, 18, 2, 32, 0, 0, [6, 26]],
    5: [134, 24, 2, 43, 0, 0, [6, 30]],
    6: [172, 16, 4, 27, 0, 0, [6, 34]],
    7: [196, 18, 4, 31, 0, 0, [6, 22, 38]],
    8: [242, 22, 2, 38, 2, 39, [6, 24, 42]],
    9: [292, 22, 3, 36, 2, 37, [6, 26, 46]],
    10: [346, 26, 4, 43, 1, 44, [6, 28, 50]],
  };

  /* ===== Format-Information (EC Level M = 00, Mask 0..7) ===== */
  const FORMAT_INFO_M = [
    0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0,
  ];

  /* ===== Versions-Information (für Version >= 7) ===== */
  const VERSION_INFO = {
    7: 0x07c94,
    8: 0x085bc,
    9: 0x09a99,
    10: 0x0a4d3,
  };

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const encoded = unescape(encodeURIComponent(str));
    const bytes = [];
    for (let i = 0; i < encoded.length; i += 1) {
      bytes.push(encoded.charCodeAt(i));
    }
    return bytes;
  }

  function pickVersion(byteLength) {
    for (let v = 1; v <= 10; v += 1) {
      const info = VERSION_TABLE_M[v];
      const totalDataBytes = info[2] * info[3] + info[4] * info[5];
      const countBits = v <= 9 ? 8 : 16;
      const overheadBits = 4 + countBits;
      const maxDataBytes = Math.floor((totalDataBytes * 8 - overheadBits) / 8);
      if (byteLength <= maxDataBytes) {
        return v;
      }
    }
    return 10;
  }

  function encodeDataCodewords(bytes, version) {
    const info = VERSION_TABLE_M[version];
    const totalDataBytes = info[2] * info[3] + info[4] * info[5];
    const countBits = version <= 9 ? 8 : 16;

    const bits = [];
    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i -= 1) {
        bits.push((val >>> i) & 1);
      }
    }

    // Mode indicator: Byte mode = 0100
    pushBits(0b0100, 4);
    const maxBytes = Math.floor((totalDataBytes * 8 - (4 + countBits)) / 8);
    const clipped = bytes.slice(0, maxBytes);
    pushBits(clipped.length, countBits);
    for (let i = 0; i < clipped.length; i += 1) {
      pushBits(clipped[i], 8);
    }

    const totalBits = totalDataBytes * 8;
    const terminatorLen = Math.min(4, totalBits - bits.length);
    pushBits(0, terminatorLen);

    while (bits.length % 8 !== 0) {
      bits.push(0);
    }

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j += 1) {
        b = (b << 1) | bits[i + j];
      }
      codewords.push(b);
    }

    const padBytes = [0xec, 0x11];
    let padIdx = 0;
    while (codewords.length < totalDataBytes) {
      codewords.push(padBytes[padIdx % 2]);
      padIdx += 1;
    }

    return codewords;
  }

  function interleaveBlocks(dataCodewords, version) {
    const info = VERSION_TABLE_M[version];
    const ecPerBlock = info[1];
    const blocksG1 = info[2];
    const dataG1 = info[3];
    const blocksG2 = info[4];
    const dataG2 = info[5];

    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;

    for (let i = 0; i < blocksG1; i += 1) {
      const slice = dataCodewords.slice(offset, offset + dataG1);
      offset += dataG1;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeRemainder(slice, ecPerBlock));
    }
    for (let i = 0; i < blocksG2; i += 1) {
      const slice = dataCodewords.slice(offset, offset + dataG2);
      offset += dataG2;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeRemainder(slice, ecPerBlock));
    }

    const result = [];
    const maxDataLen = Math.max(dataG1, dataG2);
    for (let i = 0; i < maxDataLen; i += 1) {
      for (let b = 0; b < dataBlocks.length; b += 1) {
        if (i < dataBlocks[b].length) {
          result.push(dataBlocks[b][i]);
        }
      }
    }
    for (let i = 0; i < ecPerBlock; i += 1) {
      for (let b = 0; b < ecBlocks.length; b += 1) {
        result.push(ecBlocks[b][i]);
      }
    }
    return result;
  }

  function buildMatrix(text) {
    const bytes = utf8Bytes(String(text || ''));
    const version = pickVersion(bytes.length);
    const size = version * 4 + 17;
    const dataCodewords = encodeDataCodewords(bytes, version);
    const fullCodewords = interleaveBlocks(dataCodewords, version);

    // 0 = light, 1 = dark; isFunc marks reserved function modules
    const modules = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    function setFunc(r, c, dark) {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      modules[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    }

    // Finder patterns + separators
    function drawFinder(row, col) {
      for (let r = -1; r <= 7; r += 1) {
        for (let c = -1; c <= 7; c += 1) {
          const rr = row + r;
          const cc = col + c;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const inInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          setFunc(rr, cc, inOuter && (onBorder || inInner));
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i += 1) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Alignment patterns
    const alignCoords = VERSION_TABLE_M[version][6];
    for (let i = 0; i < alignCoords.length; i += 1) {
      for (let j = 0; j < alignCoords.length; j += 1) {
        const cr = alignCoords[i];
        const cc = alignCoords[j];
        const nearTopLeft = cr <= 8 && cc <= 8;
        const nearTopRight = cr <= 8 && cc >= size - 9;
        const nearBottomLeft = cr >= size - 9 && cc <= 8;
        if (nearTopLeft || nearTopRight || nearBottomLeft) continue;

        for (let dr = -2; dr <= 2; dr += 1) {
          for (let dc = -2; dc <= 2; dc += 1) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setFunc(cr + dr, cc + dc, dist === 0 || dist === 2);
          }
        }
      }
    }

    // Reserve format info areas & dark module
    for (let i = 0; i < 9; i += 1) {
      if (i !== 6) {
        setFunc(8, i, false);
        setFunc(i, 8, false);
      }
    }
    for (let i = 0; i < 8; i += 1) {
      setFunc(8, size - 1 - i, false);
      setFunc(size - 1 - i, 8, false);
    }
    setFunc(size - 8, 8, true);

    // Version info for version >= 7
    if (version >= 7 && VERSION_INFO[version] !== undefined) {
      const vBits = VERSION_INFO[version];
      for (let i = 0; i < 18; i += 1) {
        const bit = ((vBits >>> i) & 1) === 1;
        const r = Math.floor(i / 3);
        const c = size - 11 + (i % 3);
        setFunc(r, c, bit);
        setFunc(c, r, bit);
      }
    }

    // Place data bits in zigzag
    const dataBits = [];
    for (let i = 0; i < fullCodewords.length; i += 1) {
      const cw = fullCodewords[i];
      for (let b = 7; b >= 0; b -= 1) {
        dataBits.push((cw >>> b) & 1);
      }
    }

    let bitIdx = 0;
    let upward = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col = 5;
      for (let step = 0; step < size; step += 1) {
        const row = upward ? size - 1 - step : step;
        for (let dc = 0; dc < 2; dc += 1) {
          const c = col - dc;
          if (!isFunc[row][c]) {
            modules[row][c] = bitIdx < dataBits.length ? dataBits[bitIdx] : 0;
            bitIdx += 1;
          }
        }
      }
      upward = !upward;
    }

    // Evaluate masks 0..7 and pick lowest penalty
    function maskBit(mask, r, c) {
      switch (mask) {
        case 0:
          return (r + c) % 2 === 0;
        case 1:
          return r % 2 === 0;
        case 2:
          return c % 3 === 0;
        case 3:
          return (r + c) % 3 === 0;
        case 4:
          return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
        case 5:
          return ((r * c) % 2) + ((r * c) % 3) === 0;
        case 6:
          return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
        case 7:
          return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
        default:
          return false;
      }
    }

    function applyFormatBits(grid, mask) {
      const fmt = FORMAT_INFO_M[mask];
      for (let i = 0; i <= 5; i += 1) {
        grid[8][i] = (fmt >>> (14 - i)) & 1;
      }
      grid[8][7] = (fmt >>> 8) & 1;
      grid[8][8] = (fmt >>> 7) & 1;
      grid[7][8] = (fmt >>> 6) & 1;
      for (let i = 0; i <= 5; i += 1) {
        grid[5 - i][8] = (fmt >>> (5 - i)) & 1;
      }

      for (let i = 0; i < 8; i += 1) {
        grid[8][size - 1 - i] = (fmt >>> i) & 1;
      }
      for (let i = 0; i < 7; i += 1) {
        grid[size - 1 - i][8] = (fmt >>> (14 - i)) & 1;
      }
    }

    function computePenalty(grid) {
      let penalty = 0;
      // Rule 1: runs of 5+
      for (let r = 0; r < size; r += 1) {
        let runColor = grid[r][0];
        let runLen = 1;
        for (let c = 1; c < size; c += 1) {
          if (grid[r][c] === runColor) {
            runLen += 1;
          } else {
            if (runLen >= 5) penalty += 3 + (runLen - 5);
            runColor = grid[r][c];
            runLen = 1;
          }
        }
        if (runLen >= 5) penalty += 3 + (runLen - 5);
      }
      for (let c = 0; c < size; c += 1) {
        let runColor = grid[0][c];
        let runLen = 1;
        for (let r = 1; r < size; r += 1) {
          if (grid[r][c] === runColor) {
            runLen += 1;
          } else {
            if (runLen >= 5) penalty += 3 + (runLen - 5);
            runColor = grid[r][c];
            runLen = 1;
          }
        }
        if (runLen >= 5) penalty += 3 + (runLen - 5);
      }
      // Rule 2: 2x2 blocks
      for (let r = 0; r < size - 1; r += 1) {
        for (let c = 0; c < size - 1; c += 1) {
          const v = grid[r][c];
          if (
            grid[r][c + 1] === v &&
            grid[r + 1][c] === v &&
            grid[r + 1][c + 1] === v
          ) {
            penalty += 3;
          }
        }
      }
      // Rule 4: dark ratio balance
      let dark = 0;
      for (let r = 0; r < size; r += 1) {
        for (let c = 0; c < size; c += 1) {
          if (grid[r][c]) dark += 1;
        }
      }
      const ratio = (dark * 100) / (size * size);
      penalty += Math.floor(Math.abs(ratio - 50) / 5) * 10;
      return penalty;
    }

    let bestMask = 0;
    let bestScore = Infinity;
    let bestGrid = null;

    for (let m = 0; m < 8; m += 1) {
      const candidate = modules.map((row, r) => {
        const copy = new Uint8Array(size);
        for (let c = 0; c < size; c += 1) {
          copy[c] = isFunc[r][c] ? row[c] : row[c] ^ (maskBit(m, r, c) ? 1 : 0);
        }
        return copy;
      });
      applyFormatBits(candidate, m);
      const score = computePenalty(candidate);
      if (score < bestScore) {
        bestScore = score;
        bestMask = m;
        bestGrid = candidate;
      }
    }

    return {
      version,
      mask: bestMask,
      size,
      modules: bestGrid,
    };
  }

  /**
   * Erzeugt ein scanbares SVG-Markup für den gegebenen Text (z. B. Lobby-URL).
   * Farben kommen per CSS (.qr-code: --qr-dark/--qr-light aus css/tokens.css);
   * Module nutzen currentColor, der Hintergrund ist ohne CSS transparent.
   * @param {string} text
   * @param {{ sizePx?: number; darkColor?: string; lightColor?: string; quietZone?: number }} [options]
   * @returns {string}
   */
  function generateSvg(text, options) {
    const opts = options || {};
    const quiet = typeof opts.quietZone === 'number' ? opts.quietZone : 4;
    const darkColor = opts.darkColor || 'currentColor';
    const lightColor = opts.lightColor || 'transparent';
    const sizePx = opts.sizePx || 180;

    const qr = buildMatrix(text);
    const total = qr.size + quiet * 2;

    const paths = [];
    for (let r = 0; r < qr.size; r += 1) {
      for (let c = 0; c < qr.size; c += 1) {
        if (qr.modules[r][c]) {
          paths.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
        }
      }
    }

    return `
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="qr-code"
        viewBox="0 0 ${total} ${total}"
        width="${sizePx}"
        height="${sizePx}"
        shape-rendering="crispEdges"
        role="img"
        aria-label="QR-Code für Lobby-Link"
      >
        <rect class="qr-code__bg" width="${total}" height="${total}" fill="${lightColor}" rx="1.5" />
        <path class="qr-code__modules" d="${paths.join('')}" fill="${darkColor}" />
      </svg>
    `.trim();
  }

  App.QRCode = {
    buildMatrix,
    generateSvg,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
