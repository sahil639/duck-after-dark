// Small line drawings for the screen. All on a 24 x 24 grid.
const DRAW = {
  eye: '<path class="lid" d="M2 12 Q12 3 22 12 Q12 21 2 12 Z"/><circle class="iris" cx="12" cy="12" r="3.6"/><path class="shut" d="M3 11 Q12 18 21 11 M6 14.4 L4.6 17 M12 16 V19 M18 14.4 L19.4 17"/>',
  water: '<path d="M6 3 H18 L16.6 21 H7.4 Z M6.7 9.5 Q9.5 7.6 12 9.5 T17.4 9.5"/>',
  coffee: '<path d="M4 8 H16 V17 Q16 20 13 20 H7 Q4 20 4 17 Z M16 10.5 H18 Q21 10.5 21 13.2 T18 16 H16 M8 5 Q6.8 3.8 8 2.6 M12 5 Q10.8 3.8 12 2.6"/>',
  stapler: '<path d="M3 19 H21 V16.5 H3 Z M4 14 L18 7.2 Q21 6 21 9 V11.4 L5 14.6 Z M17 16.4 V12.4"/>',
  fan: '<circle cx="12" cy="10" r="8"/><path d="M12 10 Q7.5 8.6 9 4.6 Q13.4 5 12 10 Q15.5 6.8 18.2 10.2 Q15.8 14 12 10 Q12.8 14.7 8.6 15.4 Q6.4 11.6 12 10 M12 18 V21.4 M7.5 21.4 H16.5"/>',
  cables: '<path d="M3 17 Q3 7 11 7 T19 13 T12.5 18 T7.6 13.6 T12 10.6 M19 13 V20 M17 20 H21 M17.8 20 V22.4 M20.2 20 V22.4"/>',
  beaker: '<path d="M6 3 H18 M7.2 3 V19 Q7.2 21 9.2 21 H14.8 Q16.8 21 16.8 19 V3 M7.2 11 Q9.6 9.4 12 11 T16.8 11 M13.6 14.4 H16.8 M13.6 17 H16.8"/>',
  flaskIcon: '<path d="M9.4 3 H14.6 M10.2 3 V9 L4.8 18.6 Q3.8 21 6.4 21 H17.6 Q20.2 21 19.2 18.6 L13.8 9 V3 M7 15 Q9.6 13.4 12 15 T17 15"/>',
  shock: '<path d="M3 20.5 H21 V17 H3 Z M7 17 V14.4 M17 17 V14.4 M13.4 2.6 L8.4 9.4 H12 L10.4 14.6 L16 7.6 H12.2 Z"/>',
  burner: '<path d="M12 2.6 Q16.4 6.6 14.6 10 Q13.8 11.6 12 11.6 Q10.2 11.6 9.4 10 Q8.8 8 10.6 6.4 Q11.8 5 12 2.6 M10.4 12.6 H13.6 V18.4 H10.4 Z M6 21 Q6 18.4 9 18.4 H15 Q18 18.4 18 21 Z M10.4 15.4 H4"/>',
  emberHeart: '<path d="M12 20.5 Q4.4 15.4 4.4 9.8 Q4.4 5.6 8 5.6 Q10.8 5.6 12 8.4 Q13.2 5.6 16 5.6 Q19.6 5.6 19.6 9.8 Q19.6 15.4 12 20.5 Z M12 8.6 L10.2 11.6 L13.4 13.4 L11.6 17"/>',
  syringe: '<path d="M3 21 L7.6 16.4 M6.2 13.4 L10.6 17.8 L18 10.4 L13.6 6 Z M12.2 4.6 L19.4 11.8 M15.8 8.2 L19.6 4.4 M17.8 2.6 L21.4 6.2 M8.6 11 L10.6 13 M11 8.6 L13 10.6"/>',
  off: '<path d="M19.5 14.5 A8.5 8.5 0 1 1 9.5 4.5 A7 7 0 0 0 19.5 14.5 Z"/>',
  normal: '<path d="M9 18 H15 M10 21 H14 M8.6 15 Q5.5 12.7 5.5 9 A6.5 6.5 0 0 1 18.5 9 Q18.5 12.7 15.4 15 Z"/>',
  bright: '<circle cx="12" cy="12" r="4.4"/><path d="M12 2 V4.6 M12 19.4 V22 M2 12 H4.6 M19.4 12 H22 M4.9 4.9 L6.8 6.8 M17.2 17.2 L19.1 19.1 M4.9 19.1 L6.8 17.2 M17.2 6.8 L19.1 4.9"/>',
};
export function icon(name) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "icon"); s.innerHTML = DRAW[name] ?? "";
  return s;
}
