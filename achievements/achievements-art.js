const paths={
  weather:'<path d="M16 3v2m5 3-2 1M8 4l1 2M3 9l2 1"/><path d="M13 12a4 4 0 1 1 6 3" fill="#f5dfa0"/><path d="M8 20a4 4 0 1 1 1-7 5 5 0 0 1 9 3 3 3 0 0 1-1 4Z" fill="var(--ab-white, #fffffb)"/>',
  sprout:'<path d="M12 22V9M12 15C3 16 3 6 3 6s10-1 9 9M12 10c9 1 9-9 9-9s-9-1-9 9" fill="#adc296"/>',
  book:'<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1m0-15c3-2 6-2 9-1v15c-3-1-6-1-9 1Z" fill="#f6f0d7"/><path d="M6 8h3m-3 4h3m6-4h3m-3 4h3"/>',
  bulb:'<path d="M9 18h6m-5 3h4M8.5 14.5a6 6 0 1 1 7 0c-.8.7-1.5 1.5-1.5 3.5h-4c0-2-.7-2.8-1.5-3.5Z" fill="#f4dfaa"/><path d="M12 14v-4m-2-1 2 2 2-2"/>',
  chat:'<path d="M4 3h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9l-6 4v-5a2 2 0 0 1-2-2V5a2 2 0 0 1 3-2Z" fill="#f0ecd9"/><path d="M6 8h11M6 13h7"/>',
  scenario:'<path d="M3 3h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H8l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" fill="#edf1e7"/><path d="M19 9h2a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2v2l-4-2h-5a2 2 0 0 1-2-2v-2"/><path d="m6 8 2 2 4-4"/>',
  home:'<path d="m2 11 10-9 10 9M5 9v13h14V9" fill="#e3ecd7"/><path d="M10 22v-8h5v8M7 5V2h3"/>',
  checklist:'<rect x="4" y="4" width="16" height="18" rx="2" fill="var(--ab-white, #fffffb)"/><path d="M9 2h6v4H9ZM7 12l2 2 3-4m2 3h3M7 18h10"/>',
  star:'<path d="m12 2 3 6 7 1-5 5 1 8-6-4-6 4 1-8-5-5 7-1Z" fill="#f3df9f"/>',
  flower:'<path d="M12 23v-8m0 5c-6 1-7-4-7-4s7-1 7 4" fill="#a8bd90"/><path d="M12 5c-4-8-10-1-5 3-8 1-5 9 1 6-1 8 8 8 8 0 7 3 9-5 2-7 4-7-4-11-6-2Z" fill="#e4bba5"/><circle cx="12" cy="10" r="2.5" fill="#d4b67d"/>',
  game:'<path d="M7 7h10c3 0 5 11 2 12-2 1-4-3-4-3H9s-2 4-4 3C2 18 4 7 7 7Z" fill="#e4ecd7"/><path d="M8 10v5m-2.5-2.5h5m5-1h.01m2 2h.01"/>',
  shirt:'<path d="m8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4c-1 3-7 3-8 0Z" fill="#e8d9c8"/>',
  leaf:'<path d="M20 3C9 2 3 7 5 14s14 8 15-11Z" fill="#adc296"/><path d="M4 21c2-5 5-8 11-12"/>',
  heart:'<path d="M12 21 3 12C-4 3 7-2 12 6c5-8 16-3 9 6Z" fill="#e7c4b2"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  ticket:'<path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4V6Z" fill="#f4ead4"/><path d="M12 7v2m0 2v2m0 2v2"/>',
  check:'<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="m7 12 3 3 7-7" stroke="var(--ab-white, #fffffb)" stroke-width="2"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>'
};
export function icon(name,cls='') { return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.sprout}</svg>`; }
const leaf=(x,y,angle)=>`<ellipse cx="${x}" cy="${y}" rx="4" ry="9" transform="rotate(${angle} ${x} ${y})" fill="#a8bd90" stroke="#7b946d" stroke-width="1"/>`;
const flower=(x,y)=>`<g transform="translate(${x} ${y})">${[0,72,144,216,288].map(angle=>`<ellipse cx="0" cy="-4" rx="3.5" ry="5.5" transform="rotate(${angle})" fill="#e4bba5" stroke="#c8a189" stroke-width=".6"/>`).join('')}<circle r="2.5" fill="#c6ae71"/></g>`;
export function emblem(badge,cls='') {
  const tier=badge.tier;
  const branches=tier>=2 ? `<path d="M58 108C25 101 19 81 24 57M70 108c33-7 39-27 34-51"/>${[[29,81,-35],[38,96,-45],[25,66,-25],[99,81,35],[90,96,45],[103,66,25]].map(a=>leaf(...a)).join('')}` : leaf(46,99,-40)+leaf(82,99,40);
  return `<svg class="ab-emblem ${cls}" viewBox="0 0 128 128" fill="none" stroke="#91a67b" stroke-width="1.8" aria-hidden="true"><circle cx="64" cy="64" r="57" fill="#f9faf3"/>${tier>=2?'<circle cx="64" cy="64" r="52"/>':''}<g stroke-linecap="round">${branches}</g>${tier===3?'<path d="M22 57c-10-11-4-16 0-20 7 5 10 13 0 20ZM106 57c10-11 4-16 0-20-7 5-10 13 0 20Z" fill="#e4bba5" stroke="#c8a189"/>':''}${tier>=4?flower(24,49)+flower(104,49)+flower(42,94)+flower(86,94):''}<svg x="38" y="30" width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="var(--ab-green, #58765b)" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">${paths[badge.icon] || paths.sprout}</svg>${tier===0?'<path d="M64 99V82m0 8c-12 0-12-9-12-9s12-1 12 9m0-4c12 0 12-9 12-9s-12-1-12 9" fill="#a8bd90" stroke="#7b946d"/>':''}</svg>`;
}
// One shared ticket illustration for every achievement reward, including offline previews.
export function ticketArt() {
  return `<svg class="ab-reward-ticket" viewBox="0 0 180 108" role="img" aria-label="成就抽獎券"><path d="M14 12h152a8 8 0 0 1 8 8v22a12 12 0 0 0 0 24v22a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8V66a12 12 0 0 0 0-24V20a8 8 0 0 1 8-8Z" fill="#f4e6c5" stroke="#b69b68" stroke-width="2"/><path d="M133 20v68" stroke="#b69b68" stroke-width="2" stroke-dasharray="4 5"/><rect x="22" y="24" width="98" height="60" rx="8" fill="#fffaf0" stroke="#d8c39a"/><path d="m72 31 5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2Z" fill="#8eaa83" stroke="#59745b" stroke-width="1.5"/><text x="71" y="77" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#59745b">抽獎券</text><path d="M147 34v40m6-40v40m6-40v40" stroke="#b69b68" stroke-width="2"/></svg>`;
}
export function decoration(reward,cls='') {
  const avatar=reward.kind==='avatar';
  return `<svg class="ab-decoration ${cls}" viewBox="0 0 128 128" fill="none" stroke="#81976e" stroke-width="2" aria-hidden="true">${avatar?'<path d="m44 76-9 42 24-13 11 16 10-43" fill="#d5dfbd"/><circle cx="64" cy="55" r="37" fill="#f4efd6"/><circle cx="64" cy="55" r="31"/>':'<ellipse cx="64" cy="115" rx="24" ry="5" fill="#dce4ce"/><path d="M60 66h8v47h-8Z" fill="#c8d5af"/><path d="M17 65 31 14h66l14 51Z" fill="#fbf4d4"/><path d="m25 78-7 8m86-8 7 8" stroke="#e7d58b"/>'}<svg x="44" y="31" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--ab-green, #58765b)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${paths[reward.icon] || paths.sprout}</svg></svg>`;
}
