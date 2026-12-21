# The first person they tell

A practice capstone scenario for the CFFR course (Internet Society Ontario Chapter). Work in progress, shared for internal review only.

Open the page at the GitHub Pages link, or download the folder and double-click `index.html`. Everyone in it, and Northgate Community Support, is fictional. The host is an AI-generated presenter.

## Third revision (20 Dec 2026), in `v3/`

The root page now runs the third revision (approved 21 Dec 2026). The same build is also kept in `v3/`, at https://zulqarnayen001.github.io/cffr-capstone/v3/.

What changed in v3:
- Talking clips play for the first sentence or two, then the scene cuts between still shots of the same moment from other angles (over the shoulder, close-ups, hands, wide and high shots). The 64 new stills are in `v3/assets/img/shots/` and were made with image generation only. `v3/src/shots.js` lists which shots belong to which scene.
- Each still has a slow camera move (push in, pull out or pan). Reduced motion turns this off.
- All clips re-encoded with a keyframe every second, and the player no longer speeds up or slows down video to match the voice. This removes the stutter.
- Cards, captions, choices, drawers and the start screen now animate in and out (`v3/src/motion.css`).

Saved progress is shared between the root page and v3 in the same browser, since both use the same steps.
