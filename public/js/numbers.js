/* Number systems: conversions with the working shown, and endless practice questions. */
const pad = (s, n) => String(s).padStart(n, '0'), pick = a => a[Math.floor(Math.random() * a.length)], int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const nib = s => s.replace(/(?=(.{4})+$)/g, ' ').trim();
export const toBin = (n, w = 8) => pad(n.toString(2), n > 255 ? 16 : w), toHex = n => n.toString(16).toUpperCase();
export const twos = (n, w = 8) => pad((n < 0 ? 2 ** w + n : n).toString(2), w), fromTwos = b => b[0] === '1' ? parseInt(b, 2) - 2 ** b.length : parseInt(b, 2);
export const toBCD = n => String(n).split('').map(d => pad((+d).toString(2), 4)).join(' '), fromBCD = s => +s.replace(/\s/g, '').match(/.{4}/g).map(x => parseInt(x, 2)).join('');
export const work = {
  d2b(n) { const w = n > 255 ? 16 : 8, b = toBin(n, w); return `Write the place values, then put 1 under each value you need.\n${b.split('').map((x, i) => 2 ** (w - 1 - i)).filter((v, i) => b[i] === '1').join(' + ') || 0} = ${n}\nAnswer: ${nib(b)}`; },
  b2d(b) { b = b.replace(/\s/g, ''); return `Add the place values that have a 1 under them.\n${b.split('').map((x, i) => x === '1' ? 2 ** (b.length - 1 - i) : 0).filter(Boolean).join(' + ') || 0}\nAnswer: ${parseInt(b, 2)}`; },
  d2h(n) { const o = []; let q = n; do { o.push(`${q} ÷ 16 = ${Math.floor(q / 16)} remainder ${q % 16}${q % 16 > 9 ? ' (' + toHex(q % 16) + ')' : ''}`); q = Math.floor(q / 16); } while (q); return `Divide by 16 and keep the remainders.\n${o.join('\n')}\nRead the remainders from the bottom up.\nAnswer: ${toHex(n)}`; },
  h2d(h) { return `Multiply each digit by its place value.\n${h.split('').map((c, i) => `${parseInt(c, 16)} × ${16 ** (h.length - 1 - i)}`).join(' + ')}\nAnswer: ${parseInt(h, 16)}`; },
  b2h(b) { const g = b.replace(/\s/g, '').match(/.{4}/g); return `Split the bits into groups of four from the right.\n${g.map(x => `${x} = ${parseInt(x, 2)}${parseInt(x, 2) > 9 ? ' = ' + toHex(parseInt(x, 2)) : ''}`).join('\n')}\nAnswer: ${g.map(x => toHex(parseInt(x, 2))).join('')}`; },
  h2b(h) { return `Each hexadecimal digit becomes four bits.\n${h.split('').map(c => `${c} = ${pad(parseInt(c, 16).toString(2), 4)}`).join('\n')}\nAnswer: ${h.split('').map(c => pad(parseInt(c, 16).toString(2), 4)).join(' ')}`; },
  n2t(n) { const p = pad((-n).toString(2), 8), f = p.replace(/./g, c => 1 - c); return `Write ${-n} in 8 bits: ${nib(p)}\nSwap every 0 and 1: ${nib(f)}\nAdd 1.\nAnswer: ${nib(twos(n))}`; },
  t2n(b) { return `The first bit is worth -128. The others are positive.\n${b.split('').map((x, i) => x === '1' ? (i ? 2 ** (7 - i) : -128) : null).filter(x => x !== null).join(' + ').replace(/\+ -/g, '- ')}\nAnswer: ${fromTwos(b)}`; },
  d2c(n) { return `Write each digit on its own in four bits.\n${String(n).split('').map(d => `${d} = ${pad((+d).toString(2), 4)}`).join('\n')}\nAnswer: ${toBCD(n)}`; },
  c2d(s) { return `Read each group of four bits as one digit.\n${s.split(' ').map(x => `${x} = ${parseInt(x, 2)}`).join('\n')}\nAnswer: ${fromBCD(s)}`; }
};
export const KINDS = { d2b: ['Denary to binary', 1], b2d: ['Binary to denary', 1], d2h: ['Denary to hexadecimal', 2], h2d: ['Hexadecimal to denary', 2], b2h: ['Binary to hexadecimal', 2], h2b: ['Hexadecimal to binary', 2], n2t: ['Negative number to two’s complement', 3], t2n: ['Two’s complement to denary', 3], d2c: ['Denary to BCD', 3], c2d: ['BCD to denary', 3] };
export function ask(kind) {
  const n = int(17, 255), b = toBin(n), h = toHex(n); switch (kind) {
    case 'd2b': return { q: `Write ${n} as an 8-bit binary number.`, a: b, w: work.d2b(n) }; case 'b2d': return { q: `Write the binary number ${nib(b)} in denary.`, a: String(n), w: work.b2d(b) };
    case 'd2h': { const m = pick([n, int(256, 4000)]); return { q: `Write ${m} in hexadecimal.`, a: toHex(m), w: work.d2h(m) }; } case 'h2d': { const m = pick([n, int(256, 4000)]); return { q: `Write the hexadecimal number ${toHex(m)} in denary.`, a: String(m), w: work.h2d(toHex(m)) }; }
    case 'b2h': return { q: `Write the binary number ${nib(b)} in hexadecimal.`, a: h, w: work.b2h(b) }; case 'h2b': return { q: `Write the hexadecimal number ${h} in binary.`, a: b, w: work.h2b(h) };
    case 'n2t': { const m = -int(1, 127); return { q: `Write ${m} as an 8-bit two’s complement number.`, a: twos(m), w: work.n2t(m) }; } case 't2n': { const m = -int(1, 127); return { q: `The number ${nib(twos(m))} is stored in 8-bit two’s complement. Write it in denary.`, a: String(m), w: work.t2n(twos(m)) }; }
    case 'd2c': { const m = int(10, 999); return { q: `Write ${m} in Binary Coded Decimal.`, a: toBCD(m).replace(/ /g, ''), w: work.d2c(m) }; } case 'c2d': { const m = int(10, 999); return { q: `Write the BCD value ${toBCD(m)} in denary.`, a: String(m), w: work.c2d(toBCD(m)) }; }
  }
}
export const right = (typed, a) => typed.replace(/\s/g, '').toUpperCase().replace('−', '-').replace(/^0X/, '').replace(/^0+(?=.)/, '') === a.replace(/^0+(?=.)/, '');
