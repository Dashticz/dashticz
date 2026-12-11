/* global toSlide getRandomInt settings infoMessage _DASHTICZ_VERSION _CORS_PATH Dashticz *
/* from blocks.js */
/* global convertBlock addBlock2Column Debug Domoticz isDefined language*/
/* from graph.js */
/* global DT_graph */
/* exported capitalizeFirstLetter addStyleAttribute choose createDelayedFunction*/

// eslint-disable-next-line no-unused-vars
var DT_function = (function () {
  /**Clickhandler for Dashticz block
   * @param {object} me Block definition of Dashticz block
   * @param {object} cfg Additional block configuration settings which will be merged (optional).
   */
  function clickHandler(me, cfg) {
    var block = { key: me.key };
    $.extend(
      block,
      me.block,
      me.block && {
        forcerefresh:
          me.name == 'button'
            ? me.block.forcerefreshiframe
            : me.block.forcerefresh,
      },
      cfg,
      { isPopup: true }
    );
    block.zindex = (block.zindex || 2500) + 1;
    var hasPassword = block.password;
    if (!promptPassword(hasPassword)) return;

    if (typeof block.newwindow !== 'undefined') {
      if (block.newwindow == '0') {
        //open in same window
        blockNewWindow(block, '_self');
      } else if (block.newwindow == '1') {
        //open in new tab
        blockNewWindow(block, block.title);
      } else if (block.newwindow == '2') {
        //open in modal iframe
        blockLoadFrame(block);
      } else if (block.newwindow == '3') {
        //Ajax get request
        $.ajax(checkForceRefresh(block.url, block.forcerefresh));
      } else if (block.newwindow == '4') {
        //Ajax post request
        $.post(block.url);
      } else if (block.newwindow == '5') {
        //open in new window
        blockNewWindow(
          block,
          block.title,
          'toolbar=yes,menubar=yes,titlebar=yes,statusbar=yes'
        );
      } else {
        blockLoadFrame(block);
      }
    } else if (typeof block.slide !== 'undefined') {
      toSlide(block.slide - 1);
    } else {
      blockLoadFrame(block);
    }
  }

  function blockLoadFrame(block) {
    //Displays the frame of a block after pressing it
    var id =
      'popup_' +
      (('' + block.key).replace(/[^A-Za-z0-9_-]/g, '_') ||
        getRandomInt(1, 100000));
    $('body').append(createModalDialog('openpopup', id, block));
    $('#' + id).modal('show');
    var popupBlock = 0;
    if (!block.url) {
      if (typeof block.popup !== 'undefined') {
        popupBlock =
          typeof block.popup === 'string'
            ? convertBlock(block.popup)
            : block.popup;
      } else if (block.idx) {
        //It's a Domoticz device. We create a graph block
        popupBlock = {
          devices: [block.idx],
          key: block.key + '_popup',
        };
      }
    }

    if (popupBlock) {
      var container = '#' + id + ' .modal-content';
      setTimeout(function () {
        addBlock2Column(container, 'popup', popupBlock);
      }, 200); //after 200ms the modal is visible and has a width.
    }
    $('#' + id).on('hidden.bs.modal', function () {
      $(this).data('bs.modal', null);
      if (container) Dashticz.removeBlock(container);
      $(this).remove();
    });

    if (typeof block['auto_close'] !== 'undefined') {
      setTimeout(
        function () {
          // hide() instead of remove(): hidden.bs.modal removes the block
          // and its timers and restores the page scroll.
          $('#' + id).modal('hide');
        },
        parseFloat(block['auto_close']) * 1000
      );
    }

    var $modal = $('#' + id + ' .modal-content');
    if (block.url) $modal.addClass('modal-url');
    if (popupBlock) {
      $modal.addClass(
        DT_graph.canHandle(popupBlock) ? 'modal-graph' : 'modal-popup'
      );
    }
  }

  function blockNewWindow(block, title, params) {
    var newWindow = window.open(block.url, title, params);
    if (title !== '_self' && block.auto_close && newWindow) {
      setTimeout(
        function () {
          newWindow.close();
        },
        parseFloat(block['auto_close']) * 1000
      );
    }
  }

  // eslint-disable-next-line no-unused-vars
  function checkForceRefresh(url, forcerefresh) {
    //forcerefresh is set to 1 or true:
    //   adds current time to an url as second parameter (for webcams)
    //   adds the timestamp as first parameter if there are no parameters yet
    //forcerefresh:2
    //   calls nocache.php and prevent caching by setting headers in php.
    //forcerefresh:3
    //   adds timestamp parameter to the end of the url
    // If forcerefresh is undefined then m_instance.forcerefresh will be used
    if (typeof forcerefresh !== 'undefined') {
      var str = '' + new Date().getTime();
      var mytimestamp = 't=' + str.substr(str.length - 8, 5);
      switch (forcerefresh) {
        case true:
        case 1:
          //try to add the timestamp as second parameter
          //it there are no parameters the timestamp will be added.
          //behavior changed to support cheap webcams
          if (url.indexOf('?') == -1)
            //no parameters. We will add the timestamp
            url += '?' + mytimestamp;
          else {
            //we have at least one parameters
            var pos = url.indexOf('&');
            if (pos > 0) {
              //we have more than one parameter
              //insert the timestamp as second
              /* url = url.substr(0, pos + 1) + '&' + mytimestamp + url.substr(pos); */
              url = url.substr(0, pos + 1) + mytimestamp + url.substr(pos);
            } else {
              //there is only one parameter so we add it to the end
              url += '&' + mytimestamp;
            }
          }
          break;
        case 2:
          url = settings['dashticz_php_path'] + 'nocache.php?' + url;
          break;
        case 3: //add timestamp to the end
          var sep = '&';
          if (url.indexOf('?') == -1) {
            //there is no parameter yet
            sep = '?';
          }
          url += sep + mytimestamp;
          break;
      }
    }
    return url;
  }

  var loadedResources = {};

  function loadFont(fontName, fontURL, fontFormat) {
    var id = fontName + fontFormat;
    if (loadedResources[id]) return;
    loadedResources[id] = true;
    var newStyle = document.createElement('style');
    newStyle.appendChild(
      document.createTextNode(
        '\
            @font-face {\
                font-family: ' +
          fontName +
          ";\
                src: url('" +
          fontURL +
          "') format('" +
          fontFormat +
          "');\
            }\
        "
      )
    );

    document.head.appendChild(newStyle);
  }

  function loadCSS(filename) {
    var id = filename;
    if (loadedResources[id]) return;
    loadedResources[id] = true;

    $('head').append(
      '<link rel="stylesheet" type="text/css" href="' + cssURL(filename) + '">'
    );
  }

  /* Local stylesheets get a cache busting version parameter. External ones
   * (for example Google Fonts) must stay untouched: appending '?v=' to a URL
   * that already has a query string breaks it ('?family=X?v=211'), and the
   * browser then reports 'Response was blocked by CORB'. */
  function cssURL(filename) {
    if (/^([a-z][a-z0-9+.-]*:)?\/\//i.test(filename)) return filename;
    return (
      filename +
      (filename.indexOf('?') >= 0 ? '&' : '?') +
      'v=' +
      _DASHTICZ_VERSION
    );
  }

  function loadScript(filename) {
    if (!loadedResources[filename]) {
      loadedResources[filename] = $.ajax({
        url: filename,
        dataType: 'script',
        cache: settings.cached_scripts,
      }).fail(function () {
        // Allow a retry after a temporary network error.
        delete loadedResources[filename];
      });
    }
    return loadedResources[filename];
  }

  function cached(id, callback) {
    if (!isDefined(loadedResources[id])) loadedResources[id] = callback(id);
    return loadedResources[id];
  }

  function loadDTScript(filename) {
    return loadScript(filename + '?v=' + _DASHTICZ_VERSION);
  }

  /* Form controls inside the editor popups are generated in many places and
   * rows are added and removed dynamically. They are read through their CSS
   * class, so they never needed an id or name, but browsers (Chrome's Issues
   * panel, autofill) flag every control that has neither. This gives each
   * unnamed control inside a Bootstrap modal a name derived from its own
   * class, made unique with a counter. No code reads or relies on it. */
  var fieldNameCounter = 0;
  var GENERIC_CLASS =
    /^(form-|mt-|mb-|ms-|me-|m-|p[xytbse]?-|w-|d-|dt-no-|flex|align|text-|btn|input-|col-|row|fa|is-|disabled|active)/;

  function nameFormFields(root) {
    var $controls = $(root)
      .find('input,select,textarea')
      .addBack('input,select,textarea');
    $controls.each(function () {
      if (this.id || this.name) return;
      var base = this.type || this.tagName.toLowerCase();
      var classes = (this.getAttribute('class') || '').split(/\s+/);
      for (var i = 0; i < classes.length; i++) {
        if (classes[i] && !GENERIC_CLASS.test(classes[i])) {
          base = classes[i];
          break;
        }
      }
      fieldNameCounter++;
      this.name = base + '-' + fieldNameCounter;
    });
  }

  if (typeof MutationObserver !== 'undefined' && document.body) {
    new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          if (node.nodeType !== 1) return;
          if (!node.closest('.modal') && !node.querySelector('.modal')) return;
          nameFormFields(node);
        });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  // Published documentation version that in-app help links point to. Keep
  // every deep link to the docs on docsUrl() so a change of docs version is
  // a one-line edit here.
  var DOCS_BASE_URL = 'https://dashticz.readthedocs.io/en/master/';

  /** Link to a page of the Dashticz documentation
   * @param {string} page Page relative to the docs root, e.g. 'blocks/specials/dial.html'
   * @returns {string} Absolute documentation URL
   */
  function docsUrl(page) {
    return DOCS_BASE_URL + (page || '');
  }

  /** Prompt for password
   * @function
   * @param {string} password Password
   * @returns {boolean} True: password is correct, or no password required
   */
  function promptPassword(password) {
    if (password) {
      var checkpassword = prompt('Enter password');
      if (!checkpassword) return false;
      if (checkpassword !== password) {
        //password incorrect
        infoMessage('Incorrect password', '', 3000);
        return false;
      }
    }
    return true;
  }

  function createModalDialog(dialogClass, dialogId, myFrame) {
    var setWidth = false;
    var setHeight = false;
    var mySetUrl = 'data-popup';
    var mywidth = '';
    var myheight = '';
    var url = checkForceRefresh(myFrame.url, myFrame.forcerefresh);
    if (typeof myFrame.framewidth !== 'undefined') {
      mywidth = myFrame.framewidth;
      setWidth = true;
      if (typeof mywidth === 'number') mywidth = mywidth + 'px';
    }
    if (typeof myFrame.frameheight !== 'undefined') {
      myheight = myFrame.frameheight;
      setHeight = true;
      if (typeof myheight === 'number') myheight = myheight + 'px';
    }
    var html = '<div class="modal fade ' + dialogClass;
    html +=
      '" id="' +
      dialogId +
      '" tabindex="-1" role="dialog" aria-labelledby="myModalLabel" aria-hidden="true">';

    html += '<div class="modal-dialog modal-dialog-custom';
    html += '" style="';
    html += setWidth ? 'width: ' + mywidth + '; ' : '';
    html += setHeight ? 'height: ' + myheight + '; ' : '';
    html += 'z-index: ' + myFrame.zindex + '; ';
    html += '" >';

    html += '<div class="modal-content">';
    html += '<div class="modal-header frameclose">';
    html +=
      '<button type="button" class="close" data-dismiss="modal" aria-hidden="true">&times;</button>';
    html += '</div>';

    if (myFrame.url) {
      //block should have url parameter.
      html += '<div class="modal-body modalframe">';
      if (dialogClass === 'openpopup') {
        mySetUrl = 'src';
      }
      //    html += '<div id="loadingMessage">' + language.misc.loading + '</div>';
      var htmlel = myFrame.log
        ? 'div'
        : myFrame.newwindow == 5
          ? 'img'
          : 'iframe';
      html +=
        '<' +
        htmlel +
        ' class="popupheight" ' +
        mySetUrl +
        '="' +
        url +
        '" width="100%" height="100%" frameborder="0" allowtransparency="true"';

      html += '></' + htmlel + '> ';
    }
    html += '</div>';
    html += '</div>';
    html += '</div>';
    html += '</div>';
    return html;
  }

  /** Attach callback which will be called when element gets removed from the DOM
   * @param {object} element - DOM element
   * @param {function} callback - Callback function
   *
   * @example
   *
   * onRemove(element, function() {
   *  releaseAResource(element)
   * });
   *
   */
  function onRemove(element, callback) {
    var parent = element.parentNode;
    if (!parent) throw new Error('The node must already be attached');

    var obs = new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.removedNodes.forEach(function (el) {
          if (el === element) {
            obs.disconnect();
            callback();
          }
        });
      });
    });
    obs.observe(document.body, {
      //      attributes: true,
      childList: true,
      subtree: true,
      //      characterData: true
    });
  }

  function idxIsScene(idx) {
    if (typeof idx !== 'string') return false;
    if ('s' === idx[0] && isNumeric(idx.substring(1))) return idx;
    var realidx = getIndexFromName(idx);
    if (realidx && 's' === realidx[0] && isNumeric(realidx.substring(1)))
      return realidx;
  }

  /* returns the id that can be used in the subscribe*/
  function getDomoticzIdx(idx) {
    if (typeof idx === 'number') return idx;
    //    if(idxIsScene(idx)) return idx;
    return getIndexFromName(idx);
  }

  function getIndexFromName(idx) {
    var devices = Domoticz.getAllDevices();
    if (devices[idx]) return idx;
    var id = Object.keys(devices).find(function (key) {
      return idx === devices[key].Name;
    });
    if (id) {
      var device = devices[id];
      if (device.Type === 'Group' || device.Type === 'Scene')
        return 's' + device.idx;
      return device.idx;
    }
  }

  // Text -> HTML-safe text. null/undefined give ''.
  function escapeHtml(value) {
    return String(value === null || typeof value === 'undefined' ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // language.misc[key], or the fallback text.
  function t(key, fallback) {
    var misc = (typeof language !== 'undefined' && language.misc) || {};
    return misc[key] || fallback;
  }

  // A number from a block option, kept between min and max; def when it is
  // not a number. asInt: whole numbers only.
  function clampNumber(value, def, min, max, asInt) {
    var number = asInt ? parseInt(value, 10) : parseFloat(value);
    return isNaN(number) ? def : Math.min(max, Math.max(min, number));
  }

  // POST a JSON request to a PHP bridge in vendor/dashticz/<name>.
  function bridge(name, payload) {
    return $.ajax({
      url: settings['dashticz_php_path'] + name,
      method: 'POST',
      contentType: 'application/json',
      dataType: 'json',
      data: JSON.stringify(payload),
    });
  }

  // The error text of a failed bridge call, or the fallback.
  // A message of a widget, also written to the Dashticz log (see js/debug.js).
  // level: 'warning' (default, a notification) or 'error' (it does not work).
  // always: also when the same message was logged a moment ago (a change).
  function widgetLog(widget, text, level, always) {
    if (text && typeof Debug !== 'undefined' && Debug.widget) {
      Debug.widget(widget, text, level, always);
    }
  }

  function bridgeError(jqXHR, fallback) {
    return (
      (jqXHR && jqXHR.responseJSON && jqXHR.responseJSON.error) || fallback
    );
  }

  // js/widgets.json: the special block kinds and their flags, shared by the
  // editors (and, in PHP, by js/saveblocks.php). Loaded once at startup.
  var widgetManifest = { kinds: {} };

  function loadWidgetManifest() {
    return $.getJSON('js/widgets.json?v=' + _DASHTICZ_VERSION).then(
      function (manifest) {
        widgetManifest = manifest;
        return manifest;
      }
    );
  }

  // The kinds that have the given flag, in manifest order.
  function widgetKinds(flag) {
    return Object.keys(widgetManifest.kinds).filter(function (kind) {
      return widgetManifest.kinds[kind][flag];
    });
  }

  // Columns of a new block of this kind without a width.
  function widgetDefaultWidth(kind) {
    var entry = widgetManifest.kinds[kind];
    return (entry && entry.defaultWidth) || 3;
  }

  // Rijkswaterstaat's traffic data (Traffic and Traffic info widgets): the
  // cached bridge vendor/dashticz/rws/ when PHP is the CORS proxy, else the
  // configured CORS proxy.
  function rwsTrafficUrl() {
    var api = 'https://api.rwsverkeersinfo.nl/api/traffic/';
    var phpProxy = settings['dashticz_php_path'] + 'cors.php?';
    return _CORS_PATH === phpProxy
      ? settings['dashticz_php_path'] + 'rws/index.php'
      : _CORS_PATH + api;
  }

  return {
    rwsTrafficUrl: rwsTrafficUrl,
    loadWidgetManifest: loadWidgetManifest,
    widgetKinds: widgetKinds,
    widgetDefaultWidth: widgetDefaultWidth,
    escapeHtml: escapeHtml,
    t: t,
    clampNumber: clampNumber,
    bridge: bridge,
    bridgeError: bridgeError,
    widgetLog: widgetLog,
    clickHandler: clickHandler,
    promptPassword: promptPassword,
    loadFont: loadFont,
    loadCSS: loadCSS,
    cssURL: cssURL,
    loadScript: loadScript,
    loadDTScript: loadDTScript,
    nameFormFields: nameFormFields,
    docsUrl: docsUrl,
    blockLoadFrame: blockLoadFrame,
    checkForceRefresh: checkForceRefresh,
    createModalDialog: createModalDialog,
    onRemove: onRemove,
    cached: cached,
    idxIsScene: idxIsScene,
    getDomoticzIdx: getDomoticzIdx,
  };
})();

//# sourceURL=js/dt_function.js
function capitalizeFirstLetter(string) {
  if (!string) return '';
  if (string.length === 1) return string.toUpperCase();
  return string.charAt(0).toUpperCase() + string.slice(1).toLowerCase();
}

function addStyleAttribute($element, styleAttribute) {
  var currentStyle = $element.attr('style');
  $element.attr(
    'style',
    currentStyle ? currentStyle + '; ' + styleAttribute : styleAttribute
  );
}

function choose() {
  var l = arguments.length;
  var res = undefined;
  var i = 0;
  while (typeof res === 'undefined' && i < l) {
    res = arguments[i];
    i++;
  }
  return res;
}

function createDelayedFunction(timeout) {
  var m_setTimeout = timeout;
  var m_timeout = 0;
  var deferred = $.Deferred();

  if (timeout)
    return function delayedFunction(callback) {
      if (m_timeout) clearTimeout(m_timeout);
      m_timeout = setTimeout(function () {
        return deferred.resolve(callback());
      }, m_setTimeout);
      return deferred;
    };
  else
    return function notDelayedFunction(callback) {
      return deferred.resolve(callback());
    };
}

function isNumeric(n) {
  return !isNaN(parseFloat(n)) && isFinite(n);
}
