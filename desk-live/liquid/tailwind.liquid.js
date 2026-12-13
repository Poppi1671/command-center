/* 3G's Liquid: Tailwind theme mapping (12/1/2026). Use with liquid-tokens.css loaded first.
   module.exports = { theme: { extend: require('./tailwind.liquid.js') } } */
module.exports = {
  colors: {
    lq: {
      bg: 'var(--lq-bg)', card: 'var(--lq-card)', ink: 'var(--lq-ink)', mute: 'var(--lq-mute)', line: 'var(--lq-line)',
      gold: 'var(--lq-gold)', 'gold-hi': 'var(--lq-gold-hi)', mark: 'var(--lq-mark)',
      buy: 'var(--lq-buy)', red: 'var(--lq-red)', amber: 'var(--lq-amber)',
      'w-gold': 'var(--lq-w-gold)', 'w-green': 'var(--lq-w-green)', 'w-red': 'var(--lq-w-red)', 'w-amber': 'var(--lq-w-amber)'
    }
  },
  fontFamily: { sans: ['Manrope', 'system-ui', 'sans-serif'], serif: ['"Noto Serif"', 'Georgia', 'serif'] },
  fontSize: { label: '11px', sm: '15px', base: '18px', h4: '21.6px', h3: '25.9px', h2: '37.3px', h1: '53.7px', display: '77px' },
  letterSpacing: { head: '-0.04em', eyebrow: '0.06em' },
  spacing: { 'lq-1': '4px', 'lq-2': '8px', 'lq-3': '14px', 'lq-4': '18px', 'lq-pad': '28px', 'lq-sec-s': '46px', 'lq-sec': '80px' },
  maxWidth: { lq: '1200px' },
  borderRadius: { pill: '75px', lq: '7px' },
  boxShadow: { none: 'none' },
  transitionTimingFunction: { lq: 'cubic-bezier(0.19, 1, 0.22, 1)' },
  transitionDuration: { move: '800ms', color: '400ms' },
  backgroundImage: { liquid: 'var(--lq-liquid)' }
};
