/* ===== Achievements: the table and its icons (docs/work/achievements.md) =====
   Every achievement is one line: id, category, name, what to do, icon, and options:
     c / n   a counter and the number it has to reach (shown as progress: 3 of 10)
     m       the counter is in metres: shown in feet and miles or metres and km (97-units), never stored that way
     hid     hidden until unlocked (shown as ??? on the page)
   The rules that unlock them live in 96b-ach.js; the page and the toast in 96c-ach-page.js.
   Ids are stable forever (they are stored on the device and on the account): rename the words, never the id. */

/* the categories, in page order */
const ACH_CATS = [
  ['death', 'Deaths', 'skull'], ['surv', 'Survival', 'sun'], ['mon', 'Monster', 'claw'], ['expl', 'Exploration', 'compass'],
  ['team', 'Teamwork', 'people'], ['soc', 'Social', 'link'], ['look', 'Look', 'shirt'], ['mile', 'Milestones', 'trophy'], ['secret', 'Secrets', 'question']];

/* icons: one line style (24 x 24, drawn with a 1.7 stroke, round ends), bone on ember when unlocked */
const ACH_IC = {
  skull: '<path d="M12 3.5c-4 0-7 2.9-7 6.9 0 2.2 1 3.8 2.5 4.8v3.3h9v-3.3c1.5-1 2.5-2.6 2.5-4.8 0-4-3-6.9-7-6.9z"/><circle cx="9.3" cy="10.9" r="1.5"/><circle cx="14.7" cy="10.9" r="1.5"/><path d="m12 13.4-.9 1.8h1.8zM10.2 18.5v2M13.8 18.5v2"/>',
  drop: '<path d="M12 3.5S6 10 6 14.3a6 6 0 0 0 12 0C18 10 12 3.5 12 3.5z"/><path d="M9.3 14.6a2.8 2.8 0 0 0 2.4 2.7"/>',
  drops: '<path d="M9 4S4.5 9 4.5 12.2a4.5 4.5 0 0 0 9 0C13.5 9 9 4 9 4z"/><path d="M17 11.5s-2.8 3-2.8 5a2.8 2.8 0 0 0 5.6 0c0-2-2.8-5-2.8-5z"/>',
  fall: '<path d="M3 5.5h6.5l1.4 2.2"/><path d="M16 4v12.5m-4-4 4 4 4-4"/><path d="M3.5 20.5h17"/>',
  rim: '<path d="M2.5 8.5h10.3l-1.1 3 1.5 2.6-1.1 3.3.7 3.1"/><path d="M5.2 8.5V6.2M8.4 8.5V5.4"/><circle cx="17.6" cy="11.6" r=".9"/><circle cx="19.6" cy="16.4" r=".7"/><circle cx="16.4" cy="19.4" r=".6"/>',
  wave: '<path d="M3 8c1.5 0 1.5-1.4 3-1.4S7.5 8 9 8s1.5-1.4 3-1.4S13.5 8 15 8s1.5-1.4 3-1.4S19.5 8 21 8M3 12.5c1.5 0 1.5-1.4 3-1.4s1.5 1.4 3 1.4 1.5-1.4 3-1.4 1.5 1.4 3 1.4 1.5-1.4 3-1.4 1.5 1.4 3 1.4M3 17c1.5 0 1.5-1.4 3-1.4S7.5 17 9 17s1.5-1.4 3-1.4 1.5 1.4 3 1.4 1.5-1.4 3-1.4 1.5 1.4 3 1.4"/>',
  bubbles: '<circle cx="9" cy="16" r="3.6"/><circle cx="15.5" cy="9" r="2.4"/><circle cx="11.2" cy="5.2" r="1.4"/><circle cx="17.8" cy="16.6" r="1.6"/>',
  claw: '<path d="M5.5 4c3 3.6 4.4 9 3.8 16.5M11 3.5c2.6 4 3.6 9.6 2.7 16.8M16.2 4.5c2 3.5 2.7 8.2 1.9 13.6"/>',
  jaw: '<path d="M3.5 7.5c2.6 2.8 5.4 4 8.5 4s5.9-1.2 8.5-4M3.5 16.5c2.6-2.8 5.4-4 8.5-4s5.9 1.2 8.5 4"/><path d="m7 9.6 1.1 2.7 1-2.1M14.9 10.2l1 2.1 1.1-2.7M8.6 14.9l1-2.2 1 1.8M13.4 14.5l1-1.8 1 2.2"/>',
  foot: '<path d="M10.2 21c-2.4 0-3.7-1.7-3.4-4.3.3-2.7 1.4-4.5 1.3-7.4C8 6.7 9.4 5 11.2 5s3 1.7 2.8 4.5c-.3 3 1.2 4.4 1.2 7.2 0 2.5-2 4.3-5 4.3z"/><circle cx="16.8" cy="6.2" r="1.1"/><circle cx="15.2" cy="3.6" r=".9"/><circle cx="18.6" cy="9" r="1"/>',
  feet: '<path d="M7.6 13.5c-1.9 0-2.9-1.4-2.7-3.4.2-2.1 1.1-3.6 1-5.8C5.9 2.4 7 1 8.4 1s2.4 1.4 2.2 3.6c-.2 2.3.9 3.5.9 5.7 0 2-1.6 3.2-3.9 3.2z" transform="translate(0 2.5)"/><path d="M16.4 22.5c-2.3 0-3.2-1.4-3-3.4.2-2.1 1.1-3.6 1-5.8-.1-1.9 1-3.3 2.4-3.3s2.4 1.4 2.2 3.6c-.2 2.3.9 3.5.9 5.7 0 2-1.3 3.2-3.5 3.2z"/>',
  tree: '<path d="M12 2.8 7 9.5h2.8l-4.3 5.6h3.9L5.8 20h12.4l-3.6-4.9h3.9l-4.3-5.6H17z"/><path d="M12 20v1.8"/>',
  climb: '<path d="M9 21.5V3M9 8l-3.5-2.5M9 13l4-2.2M9 17.5l-3.2-1.8"/><path d="M17 15.5V5m-3 3 3-3 3 3"/>',
  moon: '<path d="M19.5 14.6A7.8 7.8 0 1 1 9.4 4.5a6.3 6.3 0 0 0 10.1 10.1z"/>',
  sun: '<path d="M3 17.5h18M7 17.5a5 5 0 0 1 10 0M12 9.5V6.5M6.2 12 4.3 10.1M17.8 12l1.9-1.9M5 20.5h14"/>',
  flame: '<path d="M12 3c.7 3.2 5 4.9 5 9.6a5 5 0 0 1-10 0c0-2.5 1.4-3.7 2.4-5 .3 1.8 1.1 2.6 2 2.9-.4-2.9 0-5.4.6-7.5z"/><path d="M12 19.5a2 2 0 0 1-2-2c0-1.3 1.2-2 2-3.3.8 1.3 2 2 2 3.3a2 2 0 0 1-2 2z"/>',
  fire: '<path d="M4.5 21 19.5 17M4.5 17l15 4"/><path d="M12 3.5c.5 2.4 3.8 3.7 3.8 7.3a3.8 3.8 0 0 1-7.6 0c0-1.9 1.1-2.8 1.8-3.8.2 1.4.9 2 1.5 2.2-.3-2.2 0-4.1.5-5.7z"/>',
  torch: '<path d="M10.5 21.5 9 11.5h6l-1.5 10z"/><path d="M12 2.5c.4 2 3.2 3 3.2 5.6A3.2 3.2 0 0 1 12 11.3a3.2 3.2 0 0 1-3.2-3.2c0-1.5.9-2.3 1.5-3.1.2 1.1.7 1.6 1.2 1.8-.2-1.8 0-3.2.5-4.3z"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  grass: '<path d="M3.5 20.5h17M5 20.5c0-5 1-8.6 3-11.6M8.6 20.5c0-3.8-.6-6.6-2.1-9M11 20.5c0-6 1.2-10 3.6-14M14.4 20.5c0-4.4 1-7.4 3-9.4M18.4 20.5c0-3-.8-5.4-2-7"/>',
  swap: '<path d="M4 8.5h14l-3.2-3.2M20 15.5H6l3.2 3.2"/>',
  gift: '<rect x="4" y="9.5" width="16" height="11" rx="1.2"/><path d="M3 9.5h18M12 9.5v11M12 9.5C10.6 5.6 6 5.3 6.8 8.3c.3 1 2 1.2 5.2 1.2zM12 9.5c1.4-3.9 6-4.2 5.2-1.2-.3 1-2 1.2-5.2 1.2z"/>',
  cross: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 7.5v9M7.5 12h9"/>',
  bandage: '<rect x="2.6" y="8.6" width="18.8" height="6.8" rx="3.4" transform="rotate(-40 12 12)"/><path d="M10.5 10.5h.01M13.5 10.5h.01M10.5 13.5h.01M13.5 13.5h.01" stroke-width="2.4"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
  gun: '<path d="M2.5 9.5h15l1.5-1.6h2.5v2.8l-5 1.3-1.8 3.6H11l1-3.2H2.5z"/><path d="M14 12.4h-2.2M4.5 9.5V8"/>',
  axe: '<path d="M5 20.5 15.5 10"/><path d="M13.2 5.2c2.6-1.2 5.3-.7 7 1.3-2.2.6-3.3 2.2-3.2 4.8-2.2-1.2-3.8-3.4-3.8-6.1z"/>',
  rock: '<path d="M3.5 18 6.2 10l5-3.6 5.7 2.1 3.6 6.8-2.6 3.7H5.5z"/><path d="m11.2 6.4-1.3 5.8-3.7-2.2M9.9 12.2l8.2-1.5"/>',
  boulder: '<path d="M3 19.5c-.6-4.5 1-9.6 5-11.8 4.5-2.4 10.5-.6 12.3 4.2 1 2.6.7 5.4-.5 7.6z"/><path d="M8 7.7c1.6 2 1.8 4.4.8 6.6M14 9.5c-.6 1.8 0 3.6 1.5 4.6M2.5 19.5h19"/>',
  aim: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="1.2"/><path d="M12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5"/>',
  person: '<circle cx="12" cy="7.5" r="3.6"/><path d="M4.8 20.5c.9-4 3.7-6.3 7.2-6.3s6.3 2.3 7.2 6.3"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.7-3.4 3-5.4 6-5.4s5.3 2 6 5.4"/><circle cx="16.8" cy="9.2" r="2.6"/><path d="M16.2 14.2c2.6.1 4.3 1.9 4.8 4.8"/>',
  crowd: '<circle cx="12" cy="7" r="2.6"/><path d="M7.2 17c.5-3 2.4-4.8 4.8-4.8s4.3 1.8 4.8 4.8"/><circle cx="5.2" cy="9.8" r="2"/><path d="M1.8 18.5c.4-2.3 1.7-3.6 3.4-3.6"/><circle cx="18.8" cy="9.8" r="2"/><path d="M22.2 18.5c-.4-2.3-1.7-3.6-3.4-3.6"/>',
  link: '<circle cx="17.5" cy="5.5" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="m8.7 10.7 6.6-3.9M8.7 13.3l6.6 3.9"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.6 6.6 8.4 6.9 8.4-6.9"/>',
  door: '<path d="M5 20.5V4h8.5v16.5M3 20.5h18"/><path d="M20 12h-6.5m2.5-2.5L13.5 12l2.5 2.5"/><path d="M10.5 12.5h.01" stroke-width="2.4"/>',
  flag: '<path d="M5.5 21V3.5"/><path d="M5.5 4.5c3.5-1.8 6 1.6 13 0v8.5c-7 1.6-9.5-1.8-13 0"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
  crown: '<path d="M3.5 8 7.5 13 12 6l4.5 7 4-5-1.5 10.5h-14z"/><path d="M6 20.5h12"/>',
  trophy: '<path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6H4.5c0 3 1.2 4.6 3.4 5M16.5 6h3c0 3-1.2 4.6-3.4 5M12 14v3.5M8.5 20.5h7l-1-3h-5z"/>',
  hourglass: '<path d="M6.5 3.5h11M6.5 20.5h11M7.5 3.5c0 4.5 4.5 5.5 4.5 8.5s-4.5 4-4.5 8.5M16.5 3.5c0 4.5-4.5 5.5-4.5 8.5s4.5 4 4.5 8.5"/><path d="M9.8 18.2h4.4"/>',
  bolt: '<path d="M13.2 2.5 5.5 13.5h5.6l-1.3 8 8.7-11.8h-5.8z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.6 8.4-2.2 5-5 2.2 2.2-5z"/><path d="M12 3v1.6M12 19.4V21M3 12h1.6M19.4 12H21"/>',
  map: '<path d="M3.5 6.5 9 4.5l6 2 5.5-2v13L15 19.5l-6-2-5.5 2z"/><path d="M9 4.5v13M15 6.5v13"/>',
  cabin: '<path d="M3.5 11.5 12 4.5l8.5 7M6 9.6v10.9h12V9.6"/><path d="M10 20.5V15h4v5.5M6 13h3M15 13h3"/>',
  barn: '<path d="M3.5 10 7 5h10l3.5 5v10.5h-17zM3.5 10h17"/><path d="M8.5 20.5v-6.5h7v6.5M8.5 14l7 6.5M15.5 14l-7 6.5"/>',
  car: '<path d="M3 16.5v-3.2l2.4-4.8h9.2l3 4.2 3.4 1v2.8z"/><circle cx="7" cy="17" r="1.9"/><circle cx="16.8" cy="17" r="1.9"/><path d="M6.5 12.5h10M11 8.5v4"/>',
  lamp: '<path d="M12 21.5V9M9 21.5h6M8.8 9h6.4l-1.2-3.5h-4z"/><path d="M6 11.5 4.5 13M18 11.5l1.5 1.5M12 12.5v.01"/>',
  tent: '<path d="M2.5 20 12 5l9.5 15z"/><path d="M12 5v15M9.3 20 12 15.4l2.7 4.6"/>',
  roof: '<path d="M2.5 13 12 5.5l9.5 7.5"/><path d="M5 11v9.5h14V11"/><circle cx="12" cy="3" r="1.3"/>',
  helmet: '<path d="M4 15.5a8 8 0 0 1 16 0z"/><path d="M2.5 15.5h19M12 7.5v3.5M8 9.2l1 2.6M16 9.2l-1 2.6"/>',
  goggles: '<circle cx="7.5" cy="12" r="3.6"/><circle cx="16.5" cy="12" r="3.6"/><path d="M11.1 12h1.8M3.9 11 2 10.2M20.1 11l1.9-.8"/>',
  lantern: '<path d="M9 5.5h6M10 3.5h4M8.5 7.5h7l-.8 11h-5.4z"/><path d="M7 20.5h10M12 11v4"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01" stroke-width="2.6"/>',
  shirt: '<path d="M8 4 3.8 6.6l1.7 4 2-1v10.9h9V9.6l2 1 1.7-4L16 4c-.5 1.6-2 2.6-4 2.6S8.5 5.6 8 4z"/>',
  mask: '<path d="M12 3c-4.2 0-6.5 3-6.5 7.6 0 5.6 3 10.4 6.5 10.4s6.5-4.8 6.5-10.4C18.5 6 16.2 3 12 3z"/><path d="M8.2 10.5h2.6M13.2 10.5h2.6M9.5 15h.01M12 16h.01M14.5 15h.01M12 13.2h.01" stroke-width="2"/>',
  hat: '<path d="M3 17.5c2.4 1.3 5.4 2 9 2s6.6-.7 9-2"/><path d="M6.5 17.6C6.6 11 8.6 6.5 12 6.5s5.4 4.5 5.5 11.1"/><path d="M6.8 14.5c3.4.9 7 .9 10.4 0"/>',
  ruler: '<path d="M8 3h8v18H8z"/><path d="M8 6.5h3M8 10h4.5M8 13.5h3M8 17h4.5"/>',
  muscle: '<path d="M4 18.5c0-6 1.5-10.6 4.5-13.5l2.5 1.5-1.5 3.5c2.6-1.4 6.6-1 8.6 1.5 2.4 3 1 7-3.6 7z"/><path d="M4 18.5h10.5"/>',
  roar: '<path d="M3.5 9.5v5h3l5 4v-13l-5 4z"/><path d="M15 9a4 4 0 0 1 0 6M17.6 6.5a7.6 7.6 0 0 1 0 11"/>',
  branch: '<path d="M3 20.5 20.5 6"/><path d="M11.3 13.7 10 8.5M14.8 10.8l4.6 1.4M7.2 17l-3.4-1.4"/><path d="M10 8.5c-.8-1.4-2.4-2-3.8-1.6 0 1.6 1.4 2.8 3.8 1.6zM19.4 12.2c1.4-.4 2.4.4 2.4 1.7-1.4.4-2.6-.3-2.4-1.7z"/>',
  bench: '<path d="M3.5 12.5h17M3.5 8.5h17M5 12.5v7M19 12.5v7M6 8.5v4M18 8.5v4"/>',
  swim: '<circle cx="16.5" cy="6.5" r="2"/><path d="M4 12.5 9 9.5l3.6 2.7 3-1.6"/><path d="M2.5 16.5c1.6 0 1.6-1.3 3.2-1.3s1.6 1.3 3.2 1.3 1.6-1.3 3.2-1.3 1.6 1.3 3.2 1.3 1.6-1.3 3.2-1.3 1.6 1.3 3 1.3M2.5 20.5c1.6 0 1.6-1.3 3.2-1.3s1.6 1.3 3.2 1.3 1.6-1.3 3.2-1.3 1.6 1.3 3.2 1.3 1.6-1.3 3.2-1.3 1.6 1.3 3 1.3"/>',
  rapids: '<path d="M2.5 9c2.5 0 3-3 5.5-3s2.5 3 5 3 3-3 5.5-3c1.2 0 2 .6 3 1.6M2.5 14.5c2.5 0 3-3 5.5-3s2.5 3 5 3 3-3 5.5-3c1.2 0 2 .6 3 1.6M2.5 20c2.5 0 3-3 5.5-3s2.5 3 5 3 3-3 5.5-3c1.2 0 2 .6 3 1.6"/>',
  ghost: '<path d="M6 20.5V10a6 6 0 0 1 12 0v10.5l-2-1.6-2 1.6-2-1.6-2 1.6-2-1.6z"/><path d="M10 10.5h.01M14 10.5h.01" stroke-width="2.4"/>',
  hand: '<path d="M7.5 12.5V6a1.5 1.5 0 0 1 3 0v5M10.5 11V4.5a1.5 1.5 0 0 1 3 0V11M13.5 11V5.5a1.5 1.5 0 0 1 3 0v6M16.5 9.5a1.5 1.5 0 0 1 3 0V15a6.5 6.5 0 0 1-6.5 6.5h-1a6 6 0 0 1-4.9-2.6l-3.1-4.5a1.6 1.6 0 0 1 2.6-1.9l.9 1.2"/>',
  chain: '<path d="M10 14a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1 1"/><path d="M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1-1"/>',
  bone: '<path d="M7.5 9.5 14.5 16.5"/><path d="M7.5 9.5a2.2 2.2 0 1 1-2.8-2.8 2.2 2.2 0 1 1 2.8-2.8 2.2 2.2 0 1 1 2.6 2.6M14.5 16.5a2.2 2.2 0 1 1 2.8 2.8 2.2 2.2 0 1 1-2.8 2.8 2.2 2.2 0 1 1-2.6-2.6"/>',
  sleep: '<path d="M3.5 18.5h17M5 18.5v-4.5h14v4.5M7.5 14v-2.5a1.5 1.5 0 0 1 3 0V14"/><path d="M13.5 4.5h4l-4 4.5h4"/>',
  question: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .8-1 1.5v.5M12 16.9h.01"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
};

/* the achievements. Distances are in metres and only formatted for showing (1609 m reads "1.0 mi" or "1.6 km") */
const ACH = [];
{
  const A = (id, cat, name, desc, ic, o) => ACH.push({id, cat, name, desc, ic, ...o});

  /* --- Deaths: every way the woods can end you --- */
  A('d_head', 'death', 'Heads Up', 'Have your head bitten off by the monster.', 'jaw');
  A('d_half', 'death', 'Wishbone', 'Get torn in half.', 'bone');
  A('d_neck', 'death', 'Jugular', 'Have your throat torn out.', 'jaw');
  A('d_claw', 'death', 'Ribbons', 'Get clawed to pieces.', 'claw');
  A('d_stomp', 'death', 'Underfoot', 'Have your head crushed under the monster\'s foot.', 'foot');
  A('d_crush', 'death', 'Dead Weight', 'Be crushed when the monster lands on you.', 'boulder');
  A('d_ram', 'death', 'Roadkill', 'Get trampled by the monster at full speed.', 'feet');
  A('d_bled', 'death', 'Red Trail', 'Bleed to death.', 'drop');
  A('d_bledA', 'death', 'Disarmed', 'Lose an arm and bleed out.', 'drops');
  A('d_bledL', 'death', 'Legless', 'Lose a leg and bleed out.', 'drops');
  A('d_fell', 'death', 'Gravity Wins', 'Die from a fall.', 'fall');
  A('d_rim', 'death', 'Edge of the World', 'Fall off the rim at the end of the world.', 'rim');
  A('d_drown', 'death', 'Under', 'Drown.', 'bubbles');
  A('d_shot', 'death', 'Friendly Fire', 'Get shot by one of your own.', 'aim');
  A('d_bash', 'death', 'Improvised', 'Get beaten to death by the monster swinging something it picked up.', 'gun');
  A('d_thrown', 'death', 'Incoming', 'Get killed by something the monster threw.', 'rock');
  A('d_boulder', 'death', 'Flattened', 'Get flattened by a boulder.', 'boulder');
  A('d_first', 'death', 'First Blood', 'Be the first to die in a night with at least three people.', 'drop');
  A('d_quick', 'death', 'Blink', 'Die in the first minute of a night.', 'bolt');
  A('d_dawn', 'death', 'So Close', 'Die in the last thirty seconds before dawn.', 'sun');
  A('d_camp', 'death', 'Not Safe Here Either', 'Die in the light of a burning campfire.', 'fire');
  A('d_grass', 'death', 'Found You', 'Die while lying hidden in tall grass.', 'grass');
  A('d_swim', 'death', 'Nowhere to Swim', 'Be killed by the monster while you are in the water.', 'swim');
  A('d_limbs', 'death', 'Flesh Wound', 'Die having lost two or more limbs.', 'bone');
  A('d_mon', 'death', 'Hunter Becomes Hunted', 'Be killed while you are the monster.', 'claw');
  A('d_kinds', 'death', 'Connoisseur', 'Die in 8 different ways.', 'skull', {c: 'dkinds', n: 8});
  A('d_n10', 'death', 'Frequent Victim', 'Die 10 times.', 'skull', {c: 'deaths', n: 10});

  /* --- Survival --- */
  A('s_1', 'surv', 'First Light', 'Survive a night.', 'sun');
  A('s_10', 'surv', 'Old Hand', 'Survive 10 nights.', 'sun', {c: 'surv', n: 10});
  A('s_last', 'surv', 'Last One Standing', 'Be the only one left alive, out of three or more.', 'person');
  A('s_all', 'surv', 'Nobody Left Behind', 'End a night with everyone still alive, three or more of you.', 'crowd');
  A('s_dark', 'surv', 'Nyctophile', 'Survive a night without ever holding a burning light.', 'moon');
  A('s_thread', 'surv', 'By a Thread', 'Survive a night badly hurt.', 'heart');
  A('s_limb', 'surv', 'Just a Scratch', 'Survive a night after losing a limb.', 'bandage');
  A('s_long', 'surv', 'The Long Night', 'Survive a night of 45 minutes or more.', 'hourglass');
  A('s_two', 'surv', 'Double Trouble', 'Survive a night with two or more monsters.', 'claw');
  A('s_brutal', 'surv', 'No Mercy', 'Survive a night against a Brutal AI monster.', 'crown');
  A('s_grass', 'surv', 'Blend In', 'Stay hidden in tall grass while the monster passes close by.', 'grass');
  A('s_still', 'surv', 'Statue', 'Lie flat for a whole minute during a night.', 'sleep');
  A('s_free', 'surv', 'Wriggle Free', 'Fight your way out of the monster\'s grip.', 'hand');
  A('s_close', 'surv', 'Breathing Down Your Neck', 'Survive a night after the monster got within {d:3} of you.', 'eye');
  A('s_selfbind', 'surv', 'Grit Your Teeth', 'Bind your own wound.', 'bandage');

  /* --- Monster --- */
  A('m_1', 'mon', 'First Taste', 'Kill someone as the monster.', 'claw');
  A('m_10', 'mon', 'Apex', 'Kill 10 people as the monster.', 'claw', {c: 'kills', n: 10});
  A('m_50', 'mon', 'Legend of the Woods', 'Kill 50 people as the monster.', 'crown', {c: 'kills', n: 50});
  A('m_double', 'mon', 'Two for One', 'Kill two people within twenty seconds.', 'jaw');
  A('m_five', 'mon', 'Insatiable', 'Kill five people in one night.', 'skull');
  A('m_sweep', 'mon', 'Clean Sweep', 'Win a night as the monster with nobody left alive.', 'moon');
  A('m_fast', 'mon', 'Quick Work', 'Win as the monster in under ten minutes, or half the night.', 'bolt');
  A('m_head', 'mon', 'Headhunter', 'Bite someone\'s head off.', 'jaw');
  A('m_half', 'mon', 'Pull Apart', 'Tear someone in half.', 'bone');
  A('m_stomp', 'mon', 'Stomp', 'Crush someone\'s head underfoot.', 'foot');
  A('m_crush', 'mon', 'Death From Above', 'Land on someone and crush them.', 'fall');
  A('m_ram', 'mon', 'Freight Train', 'Trample someone at full speed.', 'feet');
  A('m_throw', 'mon', 'Fastball', 'Kill someone with something you threw.', 'rock');
  A('m_boulder', 'mon', 'Boulder Dash', 'Kill someone with a thrown boulder.', 'boulder');
  A('m_gun', 'mon', 'Wrong End', 'Throw a shotgun at someone and hit them.', 'gun');
  A('m_bash', 'mon', 'Tool User', 'Kill someone by hitting them with something you picked up.', 'axe');
  A('m_alone', 'mon', 'Ambush', 'Kill someone with nobody else within {d:40} of them.', 'eye');
  A('m_camp', 'mon', 'Moth to a Flame', 'Kill someone in the light of a campfire.', 'fire');
  A('m_water', 'mon', 'From the Deep', 'Kill someone while they are in the water.', 'wave');
  A('m_tree', 'mon', 'Drop In', 'Kill someone moments after coming down from a tree.', 'tree');
  A('m_climb', 'mon', 'Up a Tree', 'Climb a tree.', 'climb');
  A('m_climb25', 'mon', 'Canopy Dweller', 'Climb 25 trees.', 'climb', {c: 'climbs', n: 25});
  A('m_hide', 'mon', 'Thick Hide', 'See dawn as the monster after taking a beating.', 'heart');
  A('m_pack', 'mon', 'Pack Hunter', 'Win a night as one of two or more monsters.', 'claw');

  /* --- Exploration --- */
  A('e_rim', 'expl', 'The End of the World', 'Reach the rim where the world drops away.', 'rim');
  A('e_rim4', 'expl', 'Circumnavigator', 'Reach the rim to the north, east, south and west.', 'compass', {c: 'rims', n: 4});
  A('e_far', 'expl', 'Far From Home', 'Get {d:800} from where you started the night.', 'map');
  A('e_maps', 'expl', 'Well Travelled', 'Play a night on every kind of map.', 'map', {c: 'maps', n: 5});
  A('e_barn', 'expl', 'Barn Find', 'Step inside a barn.', 'barn');
  A('e_cabin', 'expl', 'Cabin Fever', 'Find a cabin.', 'cabin');
  A('e_house', 'expl', 'Nobody Home', 'Find a farmhouse.', 'cabin');
  A('e_wreck', 'expl', 'Wreck', 'Find a wrecked car.', 'car');
  A('e_camp', 'expl', 'Campsite', 'Find a campsite.', 'tent');
  A('e_lamp', 'expl', 'Lamplight', 'Find one of the old lamps.', 'lamp');
  A('e_places', 'expl', 'Property Inspector', 'Find every kind of place: barn, cabin, wreck, campsite and lamp.', 'compass', {c: 'places', n: 5});
  A('e_roof', 'expl', 'Up on the Roof', 'Stand on the roof of a building.', 'roof');
  A('e_wade', 'expl', 'Wet Feet', 'Wade into a river.', 'wave');
  A('e_rapid', 'expl', 'White Water', 'Get into a river where it runs fast over the rocks.', 'rapids');
  A('e_swim', 'expl', 'Into the Deep', 'Swim.', 'swim');
  A('e_swim100', 'expl', 'Strong Swimmer', 'Swim {d:300} in all.', 'swim', {c: 'swim', n: 300, m: 1});
  A('e_branch', 'expl', 'Snap', 'Break a branch off a tree.', 'branch');
  A('e_kinds', 'expl', 'Scavenger', 'Carry 10 different kinds of thing.', 'gift', {c: 'items', n: 10});
  A('e_gun', 'expl', 'Boomstick', 'Pick up a shotgun.', 'gun');
  A('e_nvg', 'expl', 'Night Eyes', 'Put on night vision goggles.', 'goggles');
  A('e_helm', 'expl', 'Hard Hat Area', 'Wear a helmet.', 'helmet');

  /* --- Teamwork --- */
  A('t_give', 'team', 'Sharing Is Caring', 'Give something to someone who asked for it.', 'gift');
  A('t_give10', 'team', 'Quartermaster', 'Give away 10 things.', 'gift', {c: 'gives', n: 10});
  A('t_ask', 'team', 'Mind If I Borrow That?', 'Ask someone for something and get it.', 'swap');
  A('t_treat', 'team', 'Patch Job', 'Bind someone else\'s wound.', 'cross');
  A('t_kindle', 'team', 'Keeper of the Flame', 'Light a cold campfire.', 'fire');
  A('t_light', 'team', 'Rekindle', 'Light a torch that was lying on the ground.', 'torch');
  A('t_borrow', 'team', 'Borrowed Fire', 'Light your torch from someone else\'s.', 'torch');
  A('t_lend', 'team', 'Pass the Flame', 'Let someone light their torch from yours.', 'fire');
  A('t_hit', 'team', 'Fight Back', 'Hurt the monster.', 'axe');
  A('t_shoot', 'team', 'Good Shot', 'Shoot the monster.', 'aim');
  A('t_save', 'team', 'Not Today', 'Hurt the monster while it has someone else in its grip.', 'hand');
  A('t_kill', 'team', 'Monster Slayer', 'Land the blow that kills the monster.', 'star');
  A('t_mob', 'team', 'Mob Justice', 'Help bring the monster down.', 'crowd');
  /* what landed the last blow: guns hit hard, an axe hurts, a stick barely does anything (owner msg 93) */
  A('t_kgun', 'team', 'Buckshot', 'Bring the monster down with a shotgun.', 'gun');
  A('t_krev', 'team', 'Six Shooter', 'Bring the monster down with a revolver.', 'aim');
  A('t_kaxe', 'team', 'Timber', 'Bring the monster down with an axe.', 'axe');
  A('t_kstick', 'team', 'Twig Justice', 'Finish the monster off with a stick.', 'branch');
  A('t_ridic', 'team', 'Against All Odds', 'Help bring down a Ridiculous monster.', 'crown');
  A('t_dmg', 'team', 'Thorn in Its Side', 'Deal 300 damage to monsters in all.', 'axe', {c: 'mdmg', n: 300});
  A('t_near', 'team', 'Stick Together', 'Spend five minutes of one night close to the others.', 'people');
  A('t_crowd', 'team', 'Safety in Numbers', 'Stand close to three other living people.', 'crowd');

  /* --- Social --- */
  A('so_online', 'soc', 'Not Alone', 'Play a night with another real person.', 'people');
  A('so_host', 'soc', 'Host', 'Host a night that someone else plays in.', 'flag');
  A('so_join', 'soc', 'Guest', 'Join someone else\'s game.', 'door');
  A('so_late', 'soc', 'Fashionably Late', 'Join a night that has already begun.', 'hourglass');
  A('so_open', 'soc', 'Open Doors', 'Play a night in a game anyone can join.', 'door');
  A('so_solo', 'soc', 'Me and the Machines', 'Play a night alone with AI.', 'person');
  A('so_friend', 'soc', 'Friendship', 'Make a friend.', 'heart');
  A('so_frnight', 'soc', 'Old Friends', 'Play a night in the same game as a friend.', 'people');
  A('so_friends5', 'soc', 'Popular', 'Have 5 friends.', 'people', {c: 'friends', n: 5});
  A('so_share', 'soc', 'Spread the Word', 'Share the game.', 'link');
  A('so_invite', 'soc', 'You\'re Invited', 'Invite a friend to your game.', 'mail');
  A('so_ghost', 'soc', 'Ghost Story', 'Keep watching for three minutes after you die.', 'ghost');

  /* --- Look --- */
  A('l_look', 'look', 'New Look', 'Change how you look in Customize.', 'shirt');
  A('l_name', 'look', 'What\'s in a Name', 'Change your name.', 'person');
  A('l_rand', 'look', 'Roll the Dice', 'Randomize your look.', 'dice');
  A('l_camo', 'look', 'Camouflage', 'Play a night in camouflage.', 'shirt');
  A('l_hockey', 'look', 'Friday Night', 'Play a night in a hockey mask.', 'mask');
  A('l_sack', 'look', 'Scarecrow', 'Play a night with a sack over your head.', 'mask');
  A('l_hats', 'look', 'Hat Collector', 'Play nights in 5 different hats.', 'hat', {c: 'hats', n: 5});
  A('l_kits', 'look', 'Prepared', 'Start a night with each of the four starting kits.', 'torch', {c: 'kits', n: 4});
  A('l_tall', 'look', 'Tall Tale', 'Play a night at the tallest height.', 'ruler');
  A('l_short', 'look', 'Small Target', 'Play a night at the shortest height.', 'ruler');
  A('l_feat', 'look', 'Specialist', 'Put everything you can into one feat.', 'muscle');

  /* --- Milestones --- */
  A('n_1', 'mile', 'Into the Woods', 'Play your first night.', 'moon');
  A('n_10', 'mile', 'Regular', 'Play 10 nights.', 'moon', {c: 'nights', n: 10});
  A('n_100', 'mile', 'Lives Out Here', 'Play 100 nights.', 'moon', {c: 'nights', n: 100});
  A('n_mon10', 'mile', 'Usual Suspect', 'Be the monster in 10 nights.', 'claw', {c: 'monn', n: 10});
  A('n_walk1', 'mile', 'Wanderer', 'Walk {d:1609} in the woods.', 'feet', {c: 'walk', n: 1609, m: 1});
  A('n_walk10', 'mile', 'Long Walk', 'Walk {d:16093} in the woods.', 'feet', {c: 'walk', n: 16093, m: 1});
  A('n_walk42', 'mile', 'Marathon', 'Walk {d:42195} in the woods.', 'feet', {c: 'walk', n: 42195, m: 1});
  A('n_hour', 'mile', 'Night Owl', 'Spend an hour in the woods.', 'hourglass', {c: 'time', n: 3600, t: 1});
  A('n_ach10', 'mile', 'Collector', 'Unlock 10 achievements.', 'trophy', {c: 'ach', n: 10});
  A('n_achall', 'mile', 'Grimwood Legend', 'Unlock every other achievement.', 'crown', {c: 'ach'});

  /* --- Secrets (hidden until unlocked) --- */
  A('x_branch', 'secret', 'Of All Things', 'Die from running into a branch.', 'branch', {hid: 1});
  A('x_veg', 'secret', 'Vegetarian', 'See dawn as the monster without killing anyone.', 'grass', {hid: 1});
  A('x_treedawn', 'secret', 'Treehugger', 'Be up a tree as the monster when dawn breaks.', 'tree', {hid: 1});
  A('x_photo', 'secret', 'Photo Finish', 'Survive the night with the monster within {d:6} of you at dawn.', 'sun', {hid: 1});
  A('x_traitor', 'secret', 'Traitor', 'Kill one of your own.', 'skull', {hid: 1});
  A('x_ffshot', 'secret', 'Wrong Target', 'Shoot one of your own.', 'aim', {hid: 1});
  A('x_david', 'secret', 'Giant Slayer', 'Bring the monster down with something you threw.', 'rock', {hid: 1});
  A('x_empty', 'secret', 'Empty Handed', 'Survive a night without ever holding anything.', 'hand', {hid: 1});
  A('x_sleep', 'secret', 'Sleep Through It', 'Lie flat for the last minute of a night you survive.', 'sleep', {hid: 1});
  A('x_leap', 'secret', 'Leap of Faith', 'As the monster, fall off the end of the world.', 'rim', {hid: 1});
  A('x_sink', 'secret', 'Can\'t Swim', 'As the monster, drown.', 'bubbles', {hid: 1});
  A('x_torch', 'secret', 'Hot Potato', 'Get killed by a thrown torch.', 'torch', {hid: 1});
  A('x_fist', 'secret', 'Bare Knuckles', 'Finish the monster off with your bare hands.', 'hand', {hid: 1});
}
const ACH_BY = Object.fromEntries(ACH.map(a => [a.id, a]));
/* "every other achievement": the last one counts all the rest */
ACH_BY.n_achall.n = ACH.length - 1;
