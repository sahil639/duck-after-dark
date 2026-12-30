// What the lab monsters sound like. Every line is "who what": [sound, loudness, speed]. For now these are sounds the game already had, so you can hear danger coming.
// Swap a name here to give a monster its own sound.
const VOICES = {
  "hand twitch": ["step", 0.3, 1.5], "hand rising": ["creak", 0.35, 1.5], "hand step": ["step", 0.32, 1.7], "hand tap": ["click", 0.45, 0.8],
  "hand stalking": ["scuttle", 0.7, 1.1], "hand tensing": ["rattle", 0.55, 0.8], "hand leaping": ["whoosh", 0.9, 0.8], "hand holding": ["chop", 0.8, 0.8], "hand squeeze": ["wet", 0.6, 0.8], "hand thrown": ["wet", 1, 1.4], "hand missed": ["bump", 0.6, 1.1], "hand fleeing": ["scuttle", 0.8, 1.35],
  "jug peel": ["wet", 0.55, 0.55], "jug opening": ["crack", 1, 0.8], "jug step": ["thud", 0.45, 1.3], "jug rearing": ["growl", 0.8, 1.25], "jug lunging": ["whoosh", 0.9, 0.6], "jug biting": ["crunch", 1, 0.8], "jug blinded": ["shriek-short", 0.5, 0.7], "jug settling": ["scrape", 0.3, 0.6],
  "wire stirring": ["rattle", 0.5, 0.7], "wire warning": ["rattle", 0.9, 1.6], "wire striking": ["whoosh", 0.9, 1.3], "wire resting": ["click", 0.8, 0.7], "wire dead": ["thud", 0.7, 0.9],
  "magnet rising": ["creak", 0.7, 0.7], "magnet step": ["click", 0.35, 0.6], "magnet gathering": ["scrape", 0.9, 0.6], "magnet shot": ["whoosh", 0.6, 1.6], "magnet yanked": ["whoosh", 1, 0.6], "magnet stuck": ["thud", 1.2, 0.7], "magnet loose": ["scrape", 0.8, 1.2],
  "tin peeking": ["creak", 0.6, 1.3], "tin out": ["gurgle", 0.9, 0.6], "tin rearing": ["gurgle", 0.8, 1.1], "tin slapping": ["whoosh", 0.8, 0.7], "tin holding": ["wet", 1, 0.7], "tin home": ["gurgle", 0.6, 0.5], "tin shut": ["thud", 1, 1], "tin dry": ["crack", 0.6, 0.6],
  "frog twitch": ["wet", 0.25, 1.5], "frog wake": ["tear", 0.7, 0.8], "frog heard": ["gurgle", 0.7, 0.8], "frog croak": ["gurgle", 0.45, 0.55], "frog aim": ["growl", 0.7, 1.5], "frog hop": ["whoosh", 0.4, 0.8], "frog land": ["wet", 0.7, 0.7], "frog tear": ["tear", 0.35, 1.2],
};
export const listen = (kit) => kit.heard.push((who, what, place) => { const v = VOICES[`${who} ${what}`]; if (v) kit.audio.play(v[0], { at: place, gain: v[1], rate: v[2], spread: 0.12 }); });
