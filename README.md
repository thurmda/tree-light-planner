# All Wound Up: Christmas Tree String Planner

An interactive 3D planner for wrapping Christmas lights in a uniform spiral around a cone, from the apex to the base.

**Live page:** https://claude.ai/artifact/DZ5qcyt3v5G9tk8zMmgDhs (private for now)

**Original project:** https://lucidex-group.github.io/cone-light-planner/

- Works out the exact number of turns for your wire length by solving the arc-length equation of a conical helix with uniform vertical pitch.
- Places every bulb at equal distances along the real 3-D length of the wire, starting over at each string.
- Gives you an installation guide: coil spacing, where strings connect, and a list of distances from the apex to mark on the cone.
- Shows the working: a panel on the left gives every formula in words with your numbers filled in, and a second tab explains each term.
- Presets for common retail strings (LED mini, 5 mm wide-angle, commercial mini, C7/C9), or enter your own figures.
- Tree view: grows a random Douglas fir at your height and diameter, then drops the lights onto it, where they catch on branches and sag. Set how full the tree is, share it by its code, or go back to a recent one.
- Twinkle: every bulb flashes on its own, with its own rhythm, attack and decay.
- Runs without a server or internet connection. It works on desktop, tablet and phone.

To use it offline, download the whole folder and open `index.html` in a browser. Cone view needs only `index.html`; Tree view also needs `tree.js` and `vendor/`, which are loaded the first time you tap Tree.

Tree view uses parts of Three.js and a needle photo from EZ-Tree, both under the MIT license. See `vendor/LICENSES.md`.
