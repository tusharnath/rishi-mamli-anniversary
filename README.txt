RISHI & MAMLI — 16 JANUARY ANNIVERSARY (VERSION 6)

OPEN THE WEBSITE
1. Extract the whole ZIP into a folder, rather than opening files directly from the ZIP.
2. Open index.html in Chrome (or another modern browser).
3. Swipe up, scroll your mouse wheel down, or tap "Swipe up to open".
   The slow transitions, flying butterflies, moving floral backdrop, petals,
   light particles and music from Version 5 are all retained.
4. Use the Motion on/off button if you want to temporarily pause the animations.

HOW TO ADD ALL 16 PHOTOS
Put your real images inside the photos folder. Use these filenames:

  01.jpg     Main couple photo: the opening anniversary slide
  02.jpg     A favourite photo of both of you
  03.jpg     A memorable day together
  04.jpg     Something funny, cute, or candid
  05.jpg     A cosy/comforting moment
  06.jpg     Mamli's solo photograph (the special slide just for her)
  07.jpg     A memory you miss when apart
  08.jpg     A photo that reminds you of her support
  09.jpg     Another favourite couple memory
  10.jpg     A meaningful picture of you together
  11.jpg     Six-photo collage: first photo
  12.jpg     Six-photo collage: second photo
  13.jpg     Six-photo collage: third photo
  14.jpg     Six-photo collage: fourth photo
  15.jpg     Six-photo collage: fifth photo
  16.jpg     Six-photo collage: sixth photo

These are ideas only. You can choose any pictures you like. The opening date
is set to 16 January; no anniversary year is assumed.

Photo handling: if your image is PNG, JPEG or WebP rather than JPG, use the
actual extension in content.js, e.g. photo: 'photos/01.png'. The photo paths
for the collage are in the "photos" array. File names and case need to match.
Save changes, then refresh the page. Placeholders show the expected file names.

If a single photo is cropped too tightly, edit its chapter in content.js:
  photo: 'photos/01.jpg', fit: 'contain',
or use position: '50% 35%' to move the crop. Default fit is cover.
Collage thumbnails are cropped to a consistent shape. Choose photos accordingly.

EDIT THE LOVE MESSAGES
Open content.js with Notepad or VS Code. Change the date, titles, text and notes.
The last slide has the same "Open my heart" hidden message from Version 5.
Use \n for a new line in a quoted string, and \' for an apostrophe inside it.
The draft captions were written without seeing the photos, so personalise them
once you have placed the pictures.

CHANGE THE ANIMATIONS
Version 5 settings are unchanged. In settings.js:
    transitionSeconds: 6.0
    openingSeconds: 7.0
    backgroundSeconds: 16
    butterflyCount: 24
    openingButterflies: 66
    transitionButterflies: 28
Motion is on by default. The website includes CSS-only backup butterflies if
canvas rendering does not initialise. If a phone struggles, reduce the counts.

CHANGE MUSIC
The same original piano-like instrumental from the previous versions is included.
Replace music/background.mp3 with an audio file you have permission to use.
The browser needs an interaction before music can start.

FILES
index.html           Main website
content.js           Editable messages, date, photo paths and collage
settings.js          Animation timings, butterfly counts and volume
style.css            Appearance and effects
app.js               Navigation and photo layouts
garden.js            Butterflies, petals and light particles
assets/garden.png    Original floral background
photos/              Add your 16 photographs here
music/               Background music

PUBLISHING
All assets are local. Nothing is published or sent online by opening this folder.
When ready, upload the CONTENTS of the extracted folder to GitHub Pages.
Enable Pages in Settings > Pages > Deploy from a branch.
A public GitHub repository and its Pages URL are public: only publish personal
photographs if you and Mamli are comfortable with that visibility.
