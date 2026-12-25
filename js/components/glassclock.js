/* global Dashticz DT_function settings */
//# sourceURL=js/components/glassclock.js
/* Glass clock: the time in large frosted glass digits with a soft glow, and
 * the weekday, the date and the seconds next to it. It is wide and low, and
 * scales to the size of its block (type 'glassclock', option scale). The
 * colour is the CSS variable --glassclock-color.
 */
var DT_glassclock = {
  name: 'glassclock',
  init: function () {
    DT_function.loadCSS(
      'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600&display=swap'
    );
    return DT_function.loadCSS('js/components/glassclock.css');
  },
  canHandle: function (block) {
    return !!(block && block.type === 'glassclock');
  },
  defaultCfg: function () {
    var cfg = {
      containerClass: 'text-center',
      scale: 1,
      icon: 'far fa-clock',
    };
    var scale = Number(settings['clock_scale']);
    if (isFinite(scale) && scale > 0) cfg.scale = scale;
    return cfg;
  },

  // The texts of the clock for a date: {time, seconds, weekday, date}.
  texts: function (now, locale) {
    function two(value) {
      return ('0' + value).slice(-2);
    }
    function format(options) {
      try {
        return new Intl.DateTimeFormat(locale, options).format(now);
      } catch (error) {
        return new Intl.DateTimeFormat('en', options).format(now);
      }
    }
    return {
      time: two(now.getHours()) + ':' + two(now.getMinutes()),
      seconds: two(now.getSeconds()) + ' sec',
      weekday: format({ weekday: 'long' }),
      date: format({ day: 'numeric', month: 'long' }),
    };
  },

  run: function (me) {
    var locale = String(settings.language || 'en').replace('_', '-');
    var $state = $(me.mountPoint + ' .dt_state');
    $state.html(
      '<div class="glassclock-face">' +
        '<div class="glassclock-time"><span></span></div>' +
        '<div class="glassclock-side">' +
        '<div class="glassclock-weekday"></div>' +
        '<div class="glassclock-date"></div>' +
        '<div class="glassclock-seconds"></div>' +
        '</div></div>'
    );
    var $face = $state.find('.glassclock-face');
    var parts = {
      time: $face.find('.glassclock-time span'),
      weekday: $face.find('.glassclock-weekday'),
      date: $face.find('.glassclock-date'),
      seconds: $face.find('.glassclock-seconds'),
    };
    var shown = {};

    // Returns true when a text that sets the width of the clock changed.
    function updateTime() {
      var texts = DT_glassclock.texts(new Date(), locale);
      var resized = false;
      Object.keys(parts).forEach(function (key) {
        if (shown[key] === texts[key]) return;
        shown[key] = texts[key];
        parts[key].text(texts[key]);
        if (key !== 'seconds') resized = true;
      });
      return resized;
    }

    function fitSize() {
      var $block = $(me.mountPoint + ' .dt_block');
      var $title = $(me.mountPoint + ' .dt_title');
      // In a grid the mount point has the real size of the tile; the block
      // itself can grow with its content (see haymanclock.js).
      var inGrid = me.$mountPoint && me.$mountPoint.hasClass('dt-grid-item');
      var $sizeBox = inGrid ? me.$mountPoint : $block;
      var titleHeight =
        $title.length && $title.is(':visible') ? $title.outerHeight(true) : 0;
      var stateMarginV =
        (parseFloat($state.css('margin-top')) || 0) +
        (parseFloat($state.css('margin-bottom')) || 0);
      var availW = $(me.mountPoint + ' .dt_content').width() || 0;
      var availH = ($sizeBox.outerHeight() || 0) - titleHeight - stateMarginV;
      if (availW <= 0 || availH <= 0) return;
      var scale = Number(me.block.scale);
      if (!isFinite(scale) || scale <= 0) scale = 1;

      // Everything in the face is sized in em: measure it once at a known
      // font size and scale that to the room there is.
      var REF = 100;
      $face.css('font-size', REF + 'px');
      var width = $face.outerWidth();
      var height = $face.outerHeight();
      if (!width || !height) return;
      var fit = Math.min(availW / width, availH / height);
      $face.css(
        'font-size',
        Math.max(6, REF * fit * Math.min(1, scale)) + 'px'
      );
    }

    updateTime();
    fitSize();
    // The width changes once the web font has arrived.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fitSize);
    }
    if (
      typeof ResizeObserver !== 'undefined' &&
      me.$mountPoint &&
      me.$mountPoint.length
    ) {
      me.glassClockResizeObserver = new ResizeObserver(fitSize);
      me.glassClockResizeObserver.observe(me.$mountPoint[0]);
    }
    Dashticz.setInterval(
      me,
      function () {
        if (updateTime()) fitSize();
      },
      1000
    );
  },
  destroy: function (me) {
    if (me.glassClockResizeObserver) {
      me.glassClockResizeObserver.disconnect();
      me.glassClockResizeObserver = null;
    }
  },
};

Dashticz.register(DT_glassclock);
