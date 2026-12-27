# Horror book covers

10 books. One picture per book: 7 made-up ones and 3 classics that anyone may use.

## What to make

- **Only the painting. No words.** I add the titles, authors, spines and wear in the game. That way the titles can be truly raised (embossed), and no letters come out wrong.
- **Size:** 1024 × 1536, upright (2:3), PNG.
- **Keep the middle safe:** nothing important in the outer 100 pixels on the left and right. I trim there.
- **Leave room for the title** where each prompt says so.
- **Save as** the file name given, in `art/books/`.

## How it sits on the texture

One 1024 × 1536 texture per book. `template.svg` in this folder shows it.

| Part | From left | Width | Holds |
|---|---|---|---|
| Spine | 0 | 128 px | title and author, turned 90° clockwise, reads top to bottom |
| Front | 128 | 896 px | your painting, title, author |

- The book is 175 mm tall, 102 mm wide and 14.6 mm thick, so 1 mm is 8.8 px.
- Keep words 40 px away from every edge, and 24 px away from the fold.
- The back cover and yellow pages are made in the game. You do not need to paint them.
- Want to design a whole cover yourself, words included? Fill the full texture like the template and add `-full` to the file name.

## The style (paste this after every prompt)

> Painted cover art for a 1970s mass-market horror paperback. Gouache and airbrush on board, visible brushwork, lurid saturated colour against deep black, dramatic light from below, slightly faded print with fine paper grain. One strong image, readable when very small. Upright 2:3 composition, 1024 x 1536. No text, no letters, no numbers, no logo, no signature, no border, no book mockup. Original design, not based on any existing book cover or film poster.

## The books

### 1. The Hollow Nest, by Marla Quill
File: `hollow-nest.png`. Title goes at the top, in blood red.

> A huge bird's nest woven from black twigs and human hair sits in a bare tree under a sick green moon. Inside it is one cracked egg with a warm yellow light glowing out, and thin pale fingers reaching from the crack. Dark empty sky in the top third.

### 2. Feathers in the Basement, by D. R. Hask
File: `feathers-basement.png`. Title goes at the top, in dirty yellow.

> Looking down a steep wooden cellar staircase. White feathers cover the lower steps and drift in the air, the last ones soaked red. In the black doorway at the bottom are two tiny round eyes. One bare light bulb. Dark wall in the top third.

### 3. It Came From The Drawer, by Vernon Pike
File: `from-the-drawer.png`. Title goes at the bottom, in acid green.

> An old wooden desk drawer slightly open in a dark office, seen from very low like a small animal would see it. A long wet hand with too many finger joints creeps over the edge, paper clips stuck to its skin. Orange light spills from inside the drawer. Dark floor in the bottom third.

### 4. Do Not Switch It Off, by Ines Corvo
File: `switch-it-off.png`. Title goes at the top, in white.

> A child's bedroom at night, lit only by a small round night light on the floor. Its circle of warm light is ringed by dozens of long dark shadow figures standing just outside the edge, all bending toward it. Black in the top third.

### 5. Moulting Season, by Agnes Thorne
File: `moulting-season.png`. Title goes at the bottom, in hot pink.

> A woman in a 1970s nightgown seen from behind at a bathroom mirror. Long wet feathers push through the skin of her shoulders. Her reflection is a huge pale bird with a calm human smile. Teal and magenta light. Dark sink in the bottom third.

### 6. The Ninth Drowned Bell, by Otto Grieve
File: `drowned-bell.png`. Title goes at the top, in gold.

> A church bell at the bottom of a black lake, with the pale faces of sleepers pressed against the inside of the bronze like glass. Weeds, silver bubbles, one shaft of cold blue light. A tiny rowing boat far above. Dark water in the top third.

### 7. Something Fed the Cat, by Lorna Vetch
File: `fed-the-cat.png`. Title goes at the bottom, in orange.

> A fat black cat sits happily on a kitchen table beside a full bowl. Behind it, a very tall thin figure made of darkness gently strokes its back with one long finger. Moonlit window, red checked tablecloth. Dark table front in the bottom third.

### 8. Dracula, by Bram Stoker
File: `dracula.png`. Title goes at the top, in blood red.

> A tall castle on a cliff whose towers and windows form the shape of a gaunt sleeping face with a white moustache. A stream of bats pours from the mouth-shaped gate. Crimson sky, black pines. Plain red sky in the top third. Do not make him look like any actor.

### 9. Frankenstein, by Mary Shelley
File: `frankenstein.png`. Title goes at the bottom, in ice blue.

> A giant hand made of stitched mismatched skin rises from Arctic ice, gently holding a tiny lit candle. Northern lights in violet and green, a distant wooden ship stuck in the ice. White and blue ice in the bottom third. No flat head, no neck bolts.

### 10. The Tell-Tale Heart, by Edgar Allan Poe
File: `tell-tale-heart.png`. Title goes at the top, in cream.

> Old wooden floorboards seen from above, with a red glow pulsing up through the gaps and the outline of a huge human heart visible beneath the planks. One board is pried up a little. A pale, cloudy blue eye looks out through a knothole. Dark boards in the top third.

## No picture needed for

The open book with the page torn out. I make that one in the game.

All ten already have a cover drawn in code, so nothing is missing. Your paintings replace them one by one. If you only have time for a few, start with 4, 10, 3 and 8: those lie on top, where players see them.

## Putting them in the game

Save the pictures in this folder, then run `python3 art/books/pack.py`.
