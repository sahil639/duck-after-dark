// Small line drawings for the screen. All on a 24 x 24 grid.
const DRAW = {
  eye: '<path class="lid" d="M2 12 Q12 3 22 12 Q12 21 2 12 Z"/><circle class="iris" cx="12" cy="12" r="3.6"/><path class="shut" d="M3 11 Q12 18 21 11 M6 14.4 L4.6 17 M12 16 V19 M18 14.4 L19.4 17"/>',
  water: '<path d="M6 3 H18 L16.6 21 H7.4 Z M6.7 9.5 Q9.5 7.6 12 9.5 T17.4 9.5"/>',
  coffee: '<path d="M4 8 H16 V17 Q16 20 13 20 H7 Q4 20 4 17 Z M16 10.5 H18 Q21 10.5 21 13.2 T18 16 H16 M8 5 Q6.8 3.8 8 2.6 M12 5 Q10.8 3.8 12 2.6"/>',
  stapler: '<path d="M3 19 H21 V16.5 H3 Z M4 14 L18 7.2 Q21 6 21 9 V11.4 L5 14.6 Z M17 16.4 V12.4"/>',
  fan: '<circle cx="12" cy="10" r="8"/><path d="M12 10 Q7.5 8.6 9 4.6 Q13.4 5 12 10 Q15.5 6.8 18.2 10.2 Q15.8 14 12 10 Q12.8 14.7 8.6 15.4 Q6.4 11.6 12 10 M12 18 V21.4 M7.5 21.4 H16.5"/>',
  cables: '<path d="M3 17 Q3 7 11 7 T19 13 T12.5 18 T7.6 13.6 T12 10.6 M19 13 V20 M17 20 H21 M17.8 20 V22.4 M20.2 20 V22.4"/>',
  off: '<path d="M19.5 14.5 A8.5 8.5 0 1 1 9.5 4.5 A7 7 0 0 0 19.5 14.5 Z"/>',
  normal: '<path d="M9 18 H15 M10 21 H14 M8.6 15 Q5.5 12.7 5.5 9 A6.5 6.5 0 0 1 18.5 9 Q18.5 12.7 15.4 15 Z"/>',
  bright: '<circle cx="12" cy="12" r="4.4"/><path d="M12 2 V4.6 M12 19.4 V22 M2 12 H4.6 M19.4 12 H22 M4.9 4.9 L6.8 6.8 M17.2 17.2 L19.1 19.1 M4.9 19.1 L6.8 17.2 M17.2 6.8 L19.1 4.9"/>',
};
export function icon(name) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "icon"); s.innerHTML = DRAW[name] ?? "";
  return s;
}
