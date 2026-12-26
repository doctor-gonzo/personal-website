// The eight Blueprint ASCII drawings. Every mark sits on a whole-character grid,
// and its ink is 1 white, 2 pale blue, 3 lime or 4 faint. ascii.js shows them.
window.asciiArt = (function () {
  // Context Engine is plain text: +, * and # are lime, and the rest is white.
  // Wide screens have room for the second drawing.
  const contextEngine = [String.raw`
                              .-------.
        .-------.         .-'' .:.:.:. ''-.
       (   ...   )    .-'' .:   [###]   :. ''-.     .-------.
        '-----.\' .-'' : .  .   .   .   .  . : ''-. (   ...   )
      *        +--+--..        . . . .        ..--+ '/.-----'
      |           |    ''--..           ..--''    |  |
   .-----.         |  []      ''--..--''      []  | --'
  [| o o |]        |      []      |      []      |       .--------.
   '--^--'         +--..          |          ..--+      (    ...   )
      |          .-''  ''--..     |     ..--''  ''-.     '-/.-----'
      '---..--.  +--..      ''--..+..--''      ..--+   ..-'
              +--|     ''--.@     |     @.--''     |--+
              :  | [===]  |.====.   .====.|  [===] |  |
 .------.     |  | [_][]  ||  | ##### |  ||  [][_] |  |
(  ...   )    '--|  [==]  ||  | ##### |  ||  [==]  |  |   .-------.
 '----.\'        | []  %  ||  | ##### |  ||  %  [] |  +--(   ...   )
       '-----+   |  ..--' |:===='   '====:| '--..  | :   '-.-----'
             :   +--'     ''--..  .  ..--''     '--+  :
    @@@@     .     ''--.. *  *  '-+-'  *  * ..--''    .     @@@@
   @   o|    :      |    ''--.. *   * ..--''    |     :    |o   @
    '._/  .------.  | []   []  ''-+-''  []   [] |   .------.\_.'
   .--.   / ... /   +--..         |         ..--+    \ ... \   .--.
  /  \ \ /_____/ .-'    ''--..    |    ..--''    '-.  \_____\ / /  \
 |   |  '-------+ +--.  ##    ''--+--''    ##  .--+   +-------' |   |
 |___|____        |   ''--..    ##  ##   ..--''   |         ____|___|
 |   |   | '------+ || | |  ''--..#..--''  | | || |+------' |   |   |
 |---+   |          ''--.. ||     +     || ..--''           |   +---|
 |   |   |                ''--..  |  ..--''                 |   |   |
                                '-+-'
`, String.raw`
             .---------.                        ..--'''--..                        .---------.
            (   . . .   )                 ..--''     .     ''--..                 (   . . .   )
             '-----. .-'            ..--''     .   .   .   .     ''--..            '-. .-----'
                    \|             +'--..    .     [###]     .    ..--'+             |/
        *            |             +'--..''--..    .   .    ..--''..--'+             |
        |            |             :   ..''--..''--.. ..--''..--''..   :             |
   .---------.       |           ..--''        ''--..+..--''        ''--..           |
 .-|  _   _  |-.-----+----------+'--..     .    .    +    .    .     ..--'+----------+         .---------.
 | | |_| |_| | |                |  [] ''--..                   ..--'' []  |                   (   . . .   )
 '-|   ___   |-'                +'--..  []  ''--..       ..--''  []  ..--'+                    '-. .-----'
   '---------'                  :   ..''--..  []  ''-+-''  []  ..--''..   :                      |/
         |                    ..--''     .  ''--..   |   ..--''  .     ''--..                    |
         -..                 +'--.. @             ''-+-''             @ ..--'+                 ..-
            ''--..           |     ''--..      .-=========-.      ..--''     |           ..--''
                  ''-+-------| [==]     +     /  .-------.  \     +     [==] |-------+-''      .---------.
 .---------.         |       | .... []  |    || :  #####  : ||    |  [] .... |       |        (   . . .   )
(   . . .   )        |       | [==]     |    || :  #####  : ||    |     [==] |       |         '-. .-----'
 '-----. .-'         |       | .... []  |    || :  #####  : ||    |  [] .... |       |           |/
        \|           |       | [==]     |     \  '-------'  /     |     [==] |       |           |
         --....      |       +'-%.. []  |      '-=========-'      |  [] ..%-'+       |      ....--
               ''''--+       :     ''--.+                         +.--''     :       +--''''
                     |       :   ..--''  ''--..             ..--''  ''--..   :       |
    .@@@@.           |       :  +'--.. *       ''--..|..--''       * ..--'+  :       |           .@@@@.
   @@@@@@@\          |       :  |   []''--.*   *     +     *   *.--''[]   |  :       |          /@@@@@@@
   @@@@   o|         |       :  +'--..   [] ''--..*     *..--'' []   ..--'+  :       |         |o   @@@@
    @@    _>         |       :      ..''--..  []  ''-+-''  []  ..--''..      :       |         <_    @@
     '.__/        .-------.  :..--''     .  ''--..   |   ..--''  .     ''--..:  .-------.        \__.'
   .--'  '-.     / . . . /   +'--..   ##    .     ''-+-''     .    ##   ..--'+   \ . . . \     .-'  '--.
.-/   .     \   /       /    | |   ''--..   ## .           . ##   ..--''   | |    \       \   /     .   \-.
| |   |\     '.__/______/    | | | |     ''--..     ###     ..--''     | | | |    \______\__.'     /|   | |
| |   | '-----.__)====='     +'--..|   | | |   ''--.. ..--''   | | |   |..--'+     '=====(__.-----' |   | |
| |___|_________    |              ''--..| | |       +       | | |..--''              |    _________|___| |
|_|_____________\   |                    ''--..      |      ..--''                    |   /_____________|_|
| |         |  | |  |                          ''--..|..--''                          |  | |  |         | |
| |         |  | |  |                                +                                |  | |  |         | |
`];

  // The others are built around the middle column of an 81 by 23 grid.
  const width = 81, height = 23, middle = 40;
  let grid, seed;

  function ink(x, y, marks, tone = 1) {
    [...marks].forEach((mark, i) => {
      const cell = grid[Math.round(y)]?.[middle + Math.round(x) + i];
      if (cell) [cell.mark, cell.tone] = [mark, tone];
    });
  }
  const center = (x, y, marks, tone) => ink(x - Math.floor(marks.length / 2), y, marks, tone);
  const stamp = (x, y, lines, tone) => lines.forEach((line, i) => center(x, y + i, line, tone));
  const star = (x, y, tone) => stamp(x, y - 1, ["|", "-+-", "|"], tone);
  const both = draw => [-1, 1].forEach(draw);

  // A line through these points, with a + where it bends.
  function path(points, tone = 2) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1], [toX, toY] = points[i];
      const mark = x === toX ? "|" : y === toY ? "-" : (x - toX) * (y - toY) > 0 ? "\\" : "/";
      const steps = Math.ceil(Math.max(Math.abs(toX - x), Math.abs(toY - y)));
      for (let j = 0; j <= steps; j++) ink(x + (toX - x) * j / steps, y + (toY - y) * j / steps, mark, tone);
      if (i > 1) ink(x, y, "+", tone);
    }
  }

  // The same stars every time.
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function sky(rows = height) {
    for (let i = 0; i < width * .8; i++) ink((random() * 2 - 1) * middle, random() * rows, random() > .85 ? "+" : ".", 4);
  }

  function cropMarks(x, y) {
    both(side => {
      for (const row of [y, height - 1 - y]) {
        ink(side * x - (side === 1 ? 5 : 0), row, side === 1 ? "-----+" : "+-----", 2);
        for (const i of [1, 2]) ink(side * x, row + (row === y ? i : -i), "|", 2);
      }
    });
  }

  const drawings = {
    "security-research"() {
      cropMarks(34, 2);
      both(side => {
        const limb = points => path(points.map(([x, y]) => [side * x, y]));
        limb([[2, 5], [7, 1], [12, 1]]);
        limb([[7, 9], [16, 7], [20, 3], [25, 3]]);
        limb([[10, 12], [20, 11], [26, 12], [29, 12]]);
        limb([[8, 16], [16, 18], [22, 21], [25, 21]]);
        for (const [x, y] of [[12, 1], [20, 3], [20, 11], [16, 18], [29, 12], [25, 21], [16, 7]]) center(x * side, y, "o", 3);
      });
      stamp(0, 4, [
        ".-----.",
        "/ o   o \\",
        "(_________)",
        "/###########\\",
        "/_____________\\",
        ".------. .------.",
        "/++++++/| |\\++++++\\",
        "/++*+++ | | +++*++\\",
        "|+**+++ | | +++**+|",
        "|++++++ | | ++++++|",
        "|+++**+ | | +**+++|",
        "|+++**+ | | +**+++|",
        "\\++++++ | | ++++++/",
        "\\+**++ | | ++**+/",
        "\\++++ | | ++++/",
        "\\___| |___/",
        "'---'"
      ], 1);
      for (let y = 9; y <= 19; y++) ink(0, y, "|", 3);
      center(0, 5, "o   o", 3);
    },

    "quantum-computing"() {
      sky();
      for (const tilt of [-1.035, 0, 1.035]) {
        for (let i = 0; i < 290; i++) {
          const angle = i / 290 * Math.PI * 2, x = Math.cos(angle) * 11, y = Math.sin(angle) * 4.9;
          ink((x * Math.cos(tilt) - y * Math.sin(tilt)) * 1.92, 11 + x * Math.sin(tilt) + y * Math.cos(tilt), i % 4 ? "." : "*", 2);
        }
      }
      for (const [x, y] of [[-20, 9], [10, 2], [12, 19]]) center(x, y, "(@)", 3);
      stamp(0, 6, [
        ".-----------.",
        "/     ||      \\",
        "|   #####-.   |",
        "|    ##   #   |",
        "|    #####'   |",
        "|    ##   #   |",
        "|   ######'   |",
        "\\     ||      /",
        "'-----------'"
      ], 1);
      both(side => {
        star(side * 30, 11 + side * 6, 1);
        star(side * 36, 11 - side * 4, 2);
      });
    },

    "ai-consciousness"() {
      sky();
      [
        "              _______________",
        "          .-'                 `-.",
        "       .-'                       `.",
        "     .'                            \\",
        "    /                               |",
        "   /                                |",
        "  |                                 |",
        "  |                                /",
        "  /       ___                     /",
        "  \\    _.-==-`         .---.      |",
        "   |     (o)          ( /\\ |     /",
        "  /     `---           \\_/ /    /",
        " /                      `-'    /",
        "/____                         |",
        "     )                        |",
        "    /_                        |",
        "      ~----                  /|",
        "     >                    .'  |",
        "     |                 .-'    |",
        "     |           _..-'        |",
        "      `---------'   |         \\",
        "                   /           \\___",
        "                .-'                `---."
      ].forEach((line, i) => ink(-25, 1 + i, line));
      for (const trace of [
        [[-15, 6], [-12, 3], [-5, 3], [-2, 5], [16, 5], [20, 2], [29, 2]],
        [[-9, 7], [-5, 7], [-2, 9], [8, 9], [13, 7], [26, 7], [30, 10], [36, 10]],
        [[-4, 12], [0, 15], [12, 15], [17, 11], [25, 11]],
        [[-3, 17], [1, 19], [15, 19], [20, 16], [32, 16]]
      ]) {
        path(trace);
        for (const [x, y] of [trace[0], trace[2], trace.at(-1)]) center(x, y, "o", 3);
      }
      star(-33, 10, 3);
      star(25, 20, 1);
    },

    "zuzalu-social-infrastructure"() {
      sky(12);
      for (let y = 19; y < height; y++) {
        for (let x = -middle; x <= middle; x += 2 + Math.floor(random() * 5)) ink(x, y, random() > .5 ? "---" : "~~", random() > .6 ? 2 : 4);
      }
      both(side => {
        for (let i = 0; i < 5; i++) {
          const x = side * (14 + i * 6), roof = 16 - Math.floor(random() * 6);
          stamp(x, roof - 3, [".", "/ \\", "/___\\"], 2);
          for (let y = roof; y < 19; y++) center(x, y, y % 2 ? "| - |" : "|[] |", y === roof ? 3 : 2);
        }
      });
      stamp(26, 2, ["____", "/####\\", "(######)", "(######)", "\\####/", "'----'"], 3);
      stamp(-23, 4, ["\\_/     v", "    \\_/"], 3);
      for (let i = 0; i < 10; i++) ink(-i, i + 1, "/" + ".".repeat(i) + "|" + ":".repeat(i) + "\\");
      for (let i = 0; i < 5; i++) center(0, 11 + i, "\\" + "+".repeat(9 - i * 2) + "|" + "#".repeat(9 - i * 2) + "/", 2);
      for (let i = 0; i < 7; i++) {
        ink(i - 8, 14 + i, "\\");
        ink(8 - i, 14 + i, "/");
        if (i >= 2) center(0, 14 + i, ".".repeat(7 - i) + "|" + ":".repeat(7 - i));
      }
      center(0, 21, "V");
    },

    "academic-research"() {
      sky(8);
      stamp(-24, 4, ["    __", "_.-(  )-.__", "---------"], 4);
      stamp(27, 3, ["\\_/  v", "    \\_/"], 3);
      for (let x = -middle; x <= middle; x += 6) {
        const roof = 12 + Math.abs(x) % 4;
        stamp(x, roof - 2, [" /\\ ", "/==\\"], 2);
        for (let y = roof; y < 22; y++) center(x, y, ["|_._|", "|/ \\|", "|| ||", "|---|"][y % 4], y % 4 === 2 ? 2 : 4);
      }
      both(side => {
        for (let i = 0; i < 9; i++) center(27 * side, 11 + i, "/" + "#".repeat(2 * Math.floor(i * .6) + 1) + "\\", 4);
        stamp(27 * side, 20, ["||", "||"]);
      });
      stamp(0, 0, [
        "+",
        "/|\\",
        "/###\\",
        "/#####\\",
        "/#######\\",
        "/#########\\",
        "^/___________\\^",
        "|-|   ___   |-|",
        "| | /  |  \\ | |",
        "| ||   +-- || |",
        "| | \\_____/ | |",
        "|=|=========|=|",
        "|:| /\\   /\\ |:|",
        "|:| ||   || |:|",
        "|:|_||___||_|:|",
        "|:| []   [] |:|",
        "|:| []   [] |:|",
        "|:|_________|:|",
        "|:|  .---.  |:|",
        "|:| /  |  \\ |:|",
        "|:| |  |  | |:|",
        "|_|_|__|__|_|_|",
        "==================="
      ], 1);
      stamp(0, 8, ["/  |  \\", "|   +-- |", "\\_____/"], 3);
      ink(-middle, 22, "=".repeat(width), 2);
    },

    "public-goods"() {
      both(side => {
        path([[0, 16], [side * 8, 12], [side * 18, 12], [side * 22, 8]], 1);
        path([[0, 11], [side * 7, 8], [side * 9, 5]], 1);
        for (const [x, y] of [[14, 12], [9, 6], [25, 8]]) {
          stamp(side * x, y, side > 0
            ? ["  .----.", " /+++/ /", "/++/.-'", "'--'  "]
            : [".----.  ", "\\ \\+++\\ ", "'- .\\++\\", "  '--'"], 2);
        }
        for (const [x, y] of [[22, 3], [9, 1]]) stamp(side * x, y, [".---.", "/  $  \\", "\\_____/"], 3);
        star(side * 32, 11, 3);
        star(side * 17, 7, 2);
        for (let x = 9; x < middle - 3; x += 3) center(side * x, 17 + Math.floor(random() * 3), random() > .5 ? "v" : "*", 4);
      });
      stamp(0, 3, [".", "/|\\", "/+|+\\", "\\+|+/", "\\|/"], 1);
      for (let y = 8; y < 18; y++) center(0, y, "||");
      ink(-middle, 19, "_".repeat(width), 4);
      stamp(0, 17, [".====================.", "'-.________________.-'", "\\##############/", "\\############/", "\\__________/"], 1);
    },

    "proof-of-human"() {
      cropMarks(32, 1);
      [
        "              .----------.",
        "          .--'  .------.  '--.",
        "       .-'  .--'        '--.  '-.",
        "     .'  .-'    .------.    '-.  '.",
        "    /  .'    .-'   __   '-.    '.  \\",
        "   /  /   .-'   .-'  '-.   '-.   \\  \\",
        "  /  /   /   .-'   __   '-.   \\   \\  .",
        " |  /   /   /   .-'  '-.   \\   \\   \\",
        " | |   /   /   /  .--.  \\   \\   |   |",
        " | |  |   /   /  /    \\  \\   |  |   |  |",
        " . |  |  |   |  | .--. |  |  |   \\  |  |",
        "   |  |  |   |  | |  | |  |  |   |  |  |",
        " | |  .  |   |  | |  | |  |   \\  |  |  .",
        " | |     |  /   | |  |  \\  \\   \\  \\  \\",
        " / |  |  | /   /  |  |   \\  \\   \\  \\  \\",
        "  /   |  /    /  /    \\   \\  \\   \\  '. '",
        " /   /  /  .-'  /  /\\  \\   '. '.  '.  '",
        "    /  /  /  .-'  /  \\  '.   '-. '-. '",
        "   '  /  / .'   .' /\\ '.  '-.   '-. '",
        "     '  /  '  .'  /  \\  '-.  '-.   '",
        "          .-'   /    '.   '-.  '",
        "             .-'  /\\  '-."
      ].forEach((line, i) => ink(-20, i + 1, line, i === 11 ? 3 : 1));
      both(side => {
        for (let i = -3; i <= 3; i++) center(side * 37, 11 + i * 2, i ? "-" : "==", 4);
      });
      center(-30, 11, "-->", 3);
      center(30, 11, "<--", 3);
    }
  };

  function cells(id, wide) {
    if (id === "context-engine") {
      const lines = contextEngine[wide ? 1 : 0].slice(1, -1).split("\n");
      const columns = Math.max(...lines.map(line => line.length));
      return lines.map(line => [...line.padEnd(columns)].map(mark => ({ mark, tone: "+*#".includes(mark) ? 3 : 1 })));
    }
    seed = 19;
    grid = Array.from({ length: height }, () => Array.from({ length: width }, () => ({ mark: " ", tone: 1 })));
    drawings[id]?.();
    return grid;
  }

  // One preformatted drawing, with a span for each run of one ink.
  return function draw(id, wide) {
    const rows = cells(id, wide), art = document.createElement("pre");
    art.style.setProperty("--columns", rows[0].length);
    art.style.setProperty("--rows", rows.length);
    let run;
    for (const row of rows) {
      for (const { mark, tone } of row) {
        if (mark !== " " && run?.dataset.ink !== String(tone)) {
          run = document.createElement("span");
          run.dataset.ink = tone;
          art.append(run);
        }
        (run || art).append(mark);
      }
      (run || art).append("\n");
    }
    return art;
  };
})();
