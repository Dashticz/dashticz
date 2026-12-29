/* global DT_function */
/* Drawings for a moving background behind the text of a tile, shared by the
 * Parcel Tracker (delivery van) and the Garbage widget (garbage truck). A
 * scene has surroundings that pass by (a street or a landscape, and the road)
 * and a subject on the right. Every layer is an own svg of 100 units high with
 * the ground at 94.5, so only whole layers move. The look is in css/scene.css.
 */
// eslint-disable-next-line no-unused-vars
var DT_scene = (function () {
  var count = 0;
  // Colors of the houses by day.
  var DAY = {
    walls: ['#e2a55f', '#6fa3c4', '#d9796a', '#e6cf86', '#7fb08c', '#cfa3b8'],
    roof: ['#a34c3a', '#566a7d', '#7d4b3c'],
    frame: '#ffffff',
    glass: '#bfe0f2',
    door: ['#ffffff', '#36566e', '#70402f'],
  };

  return {
    // A prefix for the ids of gradients, unique per tile.
    newId: function () {
      count += 1;
      return 'dt-scene-' + count + '-';
    },
    gradient: gradient,
    street: streetLayer,
    dayStreet: dayStreetLayer,
    stars: starsHtml,
    landscape: landscapeLayers,
    html: html,
    show: show,
  };

  // 0 = fully visible, 100 = invisible.
  function opacity(transparency) {
    return 1 - DT_function.clampNumber(transparency, 0, 0, 100) / 100;
  }

  function gradient(id, stops, attrs) {
    return (
      '<linearGradient id="' +
      id +
      '" ' +
      (attrs || 'x2="0" y2="1"') +
      '>' +
      stops
        .map(function (stop) {
          return (
            '<stop offset="' +
            stop[0] +
            '" stop-color="' +
            stop[1] +
            '" stop-opacity="' +
            (stop.length > 2 ? stop[2] : 1) +
            '"/>'
          );
        })
        .join('') +
      '</linearGradient>'
    );
  }

  // The same drawing of 240 units wide, repeated for a tile of any width.
  // top: units left out at the top, for a low scene.
  function layer(cls, drawing, top) {
    var height = 100 - (top || 0);
    var html =
      '<svg class="dt-scene-layer dt-scene-layer-' +
      cls +
      '" viewBox="0 ' +
      (top || 0) +
      ' 2160 ' +
      height +
      '" style="aspect-ratio:2160 / ' +
      height +
      '">';
    for (var i = 0; i < 9; i++) {
      html += '<g transform="translate(' + i * 240 + ')">' + drawing + '</g>';
    }
    return html + '</svg>';
  }

  function roadLayer(top) {
    return layer(
      'road',
      [0, 60, 120, 180]
        .map(function (x) {
          return (
            '<path d="M' +
            x +
            ' 97.5h26" stroke="#ffcf70" stroke-opacity=".4" stroke-width="1.5"/>'
          );
        })
        .join(''),
      top
    );
  }

  function streetLayer(top) {
    var lit = [
      [13, 72],
      [22, 72],
      [46, 64],
      [59, 64],
      [46, 76],
      [84, 75],
      [134, 66],
      [146, 78],
      [172, 73],
      [206, 68],
      [215, 80],
    ];
    var dark = [
      [59, 76],
      [134, 78],
      [146, 66],
      [181, 73],
      [215, 68],
    ];
    var windows = function (list, visible) {
      return list
        .map(function (p) {
          return (
            '<rect x="' +
            p[0] +
            '" y="' +
            p[1] +
            '" width="5" height="6" rx=".6" fill="#ffcf70" opacity="' +
            visible +
            '"/>'
          );
        })
        .join('');
    };
    return layer(
      'near',
      '<path fill="#1f2633" d="M4 94V66l16-13 16 13v28zM40 94V58h30v36zM74 94V70l13-10 13 10v24zM128 94V60l4-6h22l4 6v34zM162 94V68l17-13 17 13v26zM200 94V62h26v32zM27 54h4v8h-4zM186 56h4v8h-4z"/>' +
        windows(lit, 0.8) +
        windows(dark, 0.18) +
        '<path d="M114 94V60q0-4 5-4" stroke="#39424f" stroke-width="1.5" fill="none"/>' +
        '<circle cx="120" cy="57" r="11" fill="#ffcf70" opacity=".1"/>' +
        '<circle cx="120" cy="57" r="6" fill="#ffcf70" opacity=".22"/>' +
        '<circle cx="120" cy="57" r="1.7" fill="#ffe2a0"/>',
      top
    );
  }

  // The same street by day: light houses and no lamps. The sky stays black.
  function dayStreetLayer(top) {
    var windows = [
      [
        [13, 72],
        [22, 72],
      ],
      [
        [46, 64],
        [59, 64],
        [46, 76],
        [59, 76],
      ],
      [[84, 75]],
      [
        [134, 66],
        [146, 66],
        [134, 78],
        [146, 78],
      ],
      [
        [172, 73],
        [181, 73],
      ],
      [
        [206, 68],
        [215, 68],
        [206, 80],
        [215, 80],
      ],
    ];
    // x, width, top of the wall, roof
    var houses = [
      [4, 32, 66, 'M2 67 20 52 38 67z'],
      [40, 30, 58, 'M39 56h32v4H39z'],
      [74, 26, 70, 'M72 71 87 59 102 71z'],
      [128, 30, 60, 'M126 61l5-8h24l5 8z'],
      [162, 34, 68, 'M160 69 179 54 198 69z'],
      [200, 26, 62, 'M199 60h28v4H199z'],
    ];
    var html =
      '<path fill="' + DAY.roof[1] + '" d="M27 53h4v9h-4zM186 55h4v9h-4z"/>';
    houses.forEach(function (h, i) {
      var wall = DAY.walls[i % DAY.walls.length];
      html +=
        '<path fill="' +
        wall +
        '" d="M' +
        h[0] +
        ' 94V' +
        h[2] +
        'h' +
        h[1] +
        'V94z"/>' +
        '<path fill="#000" opacity=".1" d="M' +
        (h[0] + h[1] - 5) +
        ' 94V' +
        h[2] +
        'h5V94z"/>' +
        '<path fill="' +
        DAY.roof[i % DAY.roof.length] +
        '" d="' +
        h[3] +
        '"/>' +
        windows[i]
          .map(function (w) {
            return (
              '<rect x="' +
              (w[0] - 0.7) +
              '" y="' +
              (w[1] - 0.7) +
              '" width="6.4" height="7.4" rx=".6" fill="' +
              DAY.frame +
              '"/>' +
              '<rect x="' +
              w[0] +
              '" y="' +
              w[1] +
              '" width="5" height="6" fill="' +
              DAY.glass +
              '"/>' +
              '<path d="M' +
              w[0] +
              ' ' +
              (w[1] + 4) +
              'l4-4h1l-5 5z" fill="#fff" opacity=".5"/>'
            );
          })
          .join('');
    });
    [
      [27, 83],
      [52, 84],
      [92, 84],
      [139.5, 84],
      [187, 83],
    ].forEach(function (d, i) {
      html +=
        '<path fill="' +
        DAY.door[i % DAY.door.length] +
        '" d="M' +
        d[0] +
        ' 94V' +
        d[1] +
        'h5V94z"/>';
    });
    html += [
      [108, 1],
      [231, 0.85],
    ]
      .map(function (t) {
        return (
          '<g transform="translate(' +
          t[0] +
          ' 94) scale(' +
          t[1] +
          ')"><path d="M0 0v-13" stroke="#7a5b3f" stroke-width="1.8"/>' +
          '<circle cy="-19" r="8" fill="#6f9a5a"/><circle cx="-2" cy="-21" r="4.6" fill="#8db574"/></g>'
        );
      })
      .join('');
    return layer(
      'near',
      html +
        '<path d="M119 94V60q0-4 5-4" stroke="#8a939e" stroke-width="1.5" fill="none"/><path d="M122 55h6l-1 2.4h-4z" fill="#aab2bc"/>',
      top
    );
  }

  // Fixed stars above the houses, in percent of the tile.
  function starsHtml() {
    return (
      '<div class="dt-scene-stars">' +
      [
        [34, 22, 2.0],
        [41, 9, 2.7],
        [46, 31, 1.6],
        [51, 16, 2.2],
        [57, 34, 1.9],
        [60, 7, 1.8],
        [65, 23, 3.0],
        [70, 11, 1.9],
        [73, 32, 1.6],
        [78, 18, 2.2],
        [83, 6, 2.7],
        [87, 28, 1.9],
        [91, 14, 2.3],
        [95, 33, 1.8],
        [97, 7, 1.8],
      ]
        .map(function (s, i) {
          return (
            '<i style="left:' +
            s[0] +
            '%;top:' +
            s[1] +
            '%;width:' +
            s[2] +
            'px;height:' +
            s[2] +
            'px' +
            (i % 3
              ? ''
              : ';animation:dt-scene-twinkle ' +
                (4 + (i % 5)) +
                's ease-in-out -' +
                i +
                's infinite') +
            '"></i>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function landscapeLayers() {
    var trees = [
      [12, 24],
      [24, 17],
      [78, 28],
      [90, 20],
      [100, 14],
      [150, 22],
      [196, 30],
      [208, 19],
    ]
      .map(function (tree) {
        var x = tree[0];
        var h = tree[1];
        var w = Math.round(h * 0.26 * 10) / 10;
        return (
          '<path d="M' +
          x +
          ' 94v-6M' +
          (x - w) +
          ' 89 ' +
          x +
          ' ' +
          (89 - h) +
          'l' +
          w +
          ' ' +
          h +
          'z" fill="#1c3a30" stroke="#1c3a30"/>'
        );
      })
      .join('');
    return (
      '<svg class="dt-scene-moon" viewBox="0 0 44 100">' +
      '<circle cx="22" cy="54" r="18" fill="#ffcf70" opacity=".08"/>' +
      '<circle cx="22" cy="54" r="10" fill="#ffcf70" opacity=".14"/>' +
      '<circle cx="22" cy="54" r="5.5" fill="#ffe9bd"/></svg>' +
      layer(
        'far',
        '<path d="M0 94V74Q30 56 62 70T122 66 182 72 240 74V94z" fill="#152030"/>'
      ) +
      layer('near', trees)
    );
  }

  /* options:
       cls                  - class of the whole scene
       surroundings         - html of the layers behind the road
       top                  - units left out at the top (see layer)
       subject, width       - svg drawing at the right and its width in units
       sceneTransparency    - of the surroundings, in percent
       subjectTransparency  - of the subject, in percent
       dim                  - extra factor for the surroundings
       speed                - in percent, 100 = normal */
  function html(options) {
    var top = options.top || 0;
    var height = 100 - top;
    return (
      '<div class="dt-scene ' +
      options.cls +
      '" style="--scene-speed:' +
      100 / DT_function.clampNumber(options.speed, 100, 20, 300) +
      '" aria-hidden="true">' +
      (options.sky
        ? '<div class="dt-scene-sky" style="opacity:' +
          opacity(options.sceneTransparency) +
          '">' +
          options.sky +
          '</div>'
        : '') +
      '<div class="dt-scene-in">' +
      '<div class="dt-scene-surroundings" style="opacity:' +
      opacity(options.sceneTransparency) * (options.dim || 1) +
      '">' +
      (options.surroundings || '') +
      '<div class="dt-scene-ground" style="bottom:' +
      (5 / height) * 100 +
      '%"></div>' +
      roadLayer(top) +
      '</div><svg class="dt-scene-subject" viewBox="0 ' +
      top +
      ' ' +
      options.width +
      ' ' +
      height +
      '" style="aspect-ratio:' +
      options.width +
      ' / ' +
      height +
      ';opacity:' +
      opacity(options.subjectTransparency) +
      '">' +
      options.subject +
      '</svg></div></div>'
    );
  }

  // Only a changed scene is drawn again, so a refresh does not restart it.
  function show($block, sceneHtml) {
    var $scene = $block.children('.dt-scene');
    if ($scene.length && $block.data('dtScene') === sceneHtml) return;
    $block.data('dtScene', sceneHtml);
    $scene.remove();
    $block.toggleClass('dt-has-scene', !!sceneHtml);
    if (sceneHtml) $block.prepend(sceneHtml);
  }
})();
