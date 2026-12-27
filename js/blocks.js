/* eslint-disable no-debugger */
/*global getBlockTypesBlock, language, settings DashticzDeviceRules*/
/*global Dashticz, DashticzLayoutEditor, DT_function, Domoticz, Debug */
/*global moment, number_format, DT_lms_api */
/*from bundle.js*/
/*global isDefined*/
/*from main.js*/
/*global toSlide disableStandby infoMessage*/
/*from dt_function.js*/
/* global capitalizeFirstLetter choose */
/*from switches.js*/
/*global  getIconStatusClass slideDevice*/
/*from custom.js*/
/*global afterGetDevices*/
/*unknown. probably a bug ...*/
/*global google*/
/*from config.js (or main.js)*/
/*global blocks*/
/* exported getSecurityBlock getSelectorSwitch*/

var alldevices = 'initial value';

var oldstates = [];
var onOffstates = [];

/**
 * Build all the blocks in a column.
 * @param {array} cols - Array containing all block definitions
 * @param {string | number} c - Column id
 * @param {string} screendiv - Screen div must contain row. Blocks will be mounted into
 * @param {boolean} standby - true if building standby screen
 *
 * Build all the blocks in a column
 */
// eslint-disable-next-line no-unused-vars
function getBlock(cols, c, screendiv, standby) {
  if (typeof cols !== 'undefined') {
    var columndiv = screendiv + ' .row .col' + c;
    var colclass = '';
    if (c === 'bar') colclass = 'transbg dark';
    var colwidth = 'col-sm-' + (cols.width ? cols.width + ' ' : '12 ');
    // data-colindex is required for layout/device/widget editors (incl. standby).
    $(screendiv + ' .row').append(
      '<div data-colindex="' +
        c +
        '" class="' +
        colwidth +
        ' col-xs-12 ' +
        (standby ? '' : 'sortable ') +
        'col' +
        c +
        ' ' +
        colclass +
        '"></div>'
    );
    cols.blocks &&
      cols['blocks'].forEach(function (b, i) {
        if (b) addBlock2Column(columndiv, c, b);
        else {
          Debug.log(
            Debug.ERROR,
            'Block number ' + i + ' in column ' + c + ' is undefined.'
          );
        }
      });
  }
}
/**Adds a block to a column
 * @param {string} columndiv - div to add block to
 * @param {string} c - Column id
 * @param {object | string | number} b - string, as key for block object, object or number
 * @param {function} prepareContainer - optional hook before the component mounts
 *
 * If b is a number then it represents a device id.
 */
var previousblock = 0;

function addBlock2Column(columndiv, c, b, prepareContainer) {
  if (typeof b === 'undefined') {
    console.log('Block undefined after block ', previousblock);
    return null;
  }
  previousblock = b;
  var myblockselector = Dashticz.mountNewContainer(columndiv);
  if (prepareContainer) prepareContainer(myblockselector);
  var newBlock = b;
  try {
    if (typeof b !== 'object') newBlock = convertBlock(b, c);
    if (c === 'popup') newBlock.isPopup = true;
    if (
      c === 'bar' &&
      newBlock &&
      typeof newBlock.type === 'string' &&
      /^[a-z0-9_-]+$/i.test(newBlock.type)
    ) {
      // Stable wrapper classes keep topbar layout independent of :has()
      // support and nested Bootstrap percentage widths.
      $(myblockselector).addClass(
        'dt-topbar-item dt-topbar-' + newBlock.type.toLowerCase()
      );
    }
    if (newBlock.blocks) {
      newBlock.blocks.forEach(function (aBlock) {
        addBlock2Column(myblockselector, '', aBlock);
      });
      $(myblockselector).attr('data-id', newBlock.key);
      return myblockselector;
    }
    if (Array.isArray(newBlock)) {
      newBlock.forEach(function (aBlock) {
        addBlock2Column(myblockselector, '', aBlock);
      });
      return myblockselector;
    }

    if (!Dashticz.mount(myblockselector, newBlock))
      Dashticz.mountDefaultBlock(myblockselector, newBlock);
  } catch (error) {
    renderUnavailableBlock(myblockselector, newBlock, b, error);
  }
  return myblockselector;
}

function renderUnavailableBlock(mountPoint, block, key, error) {
  var blockConfig = block && !Array.isArray(block) ? block : {};
  var blockKey = blockConfig.key || String(key);
  var title = blockConfig.title || blockKey;
  var width = blockConfig.width || 4;
  var $fallback = $('<div>')
    .attr('data-id', blockKey)
    .addClass(
      'mh transbg dt_block block_unavailable col-xs-' + parseInt(width, 10)
    )
    .text(title);

  $(mountPoint).empty().append($fallback);
  console.error('Unable to mount block ' + blockKey, error);
  Debug.log(Debug.ERROR, 'Unable to mount block ' + blockKey);
}

function convertBlock(blocktype, c) {
  var block = {};
  block.type = blocktype;
  $.extend(block, blocks[blocktype]);
  // Keep the render column separate from the user-configurable property c.
  // The latter may be hand-written and must survive editor round-trips exactly.
  block._dashticzColumn = c;
  block.key = block.key || blocktype;

  //Check for Domoticz device block
  if (isDomoticzDevice(block.type)) {
    block.width = (blocks[block.type] && blocks[block.type].width) || 4;
    block.idx = block.idx || block.type;
  }
  return block;
}

function getCustomFunction(functionname, block, afterupdate) {
  var functiondevname = functionname + '_' + block.key;
  if (typeof window[functiondevname] === 'function') {
    try {
      if (functionname === 'getBlock') return window[functiondevname](block);

      window[functiondevname](block, afterupdate);
    } catch (err) {
      console.error('Error calling ' + functionname, err);
      var line = RegExp('(?::)(.*:.*)\\)').exec(err.stack)[1];
      infoMessage(
        'Error: ' + err.message,
        'Check function ' + functiondevname + ' in custom.js line ' + line,
        30000
      );
    }
  }
}

/* Device Config -> Text: per-block title/value font size (px) and text
   alignment, saved as fontsize_title/fontsize_value/textalign. The sizes are
   passed as CSS variables; css/creative.css's .dt-fs-title/.dt-fs-value/
   .dt-align-* rules apply them over the theme's own (!important) sizes. */
function applyBlockTextStyle($div, block) {
  var titleSize = parseInt(block.fontsize_title, 10);
  var valueSize = parseInt(block.fontsize_value, 10);
  var align = String(block.textalign || '').toLowerCase();
  var valign = String(block.textvalign || '').toLowerCase();
  $div.each(function () {
    this.style.setProperty(
      '--dt-fs-title',
      titleSize > 0 ? titleSize + 'px' : ''
    );
    this.style.setProperty(
      '--dt-fs-value',
      valueSize > 0 ? valueSize + 'px' : ''
    );
  });
  $div
    .toggleClass('dt-fs-title', titleSize > 0)
    .toggleClass('dt-fs-value', valueSize > 0)
    .removeClass(
      'dt-align-left dt-align-center dt-align-right dt-valign-top dt-valign-middle dt-valign-bottom'
    );
  if (['left', 'center', 'right'].indexOf(align) > -1) {
    $div.addClass('dt-align-' + align);
  }
  if (['top', 'middle', 'bottom'].indexOf(valign) > -1) {
    $div.addClass('dt-valign-' + valign);
  }
}

/* Device Config -> Reverse (block.reverseicon): swaps which state dims the
   icon/image. css/creative.css's .dt-icon-reverse rules do the work. */
function applyBlockIconStyle($div, block) {
  $div.toggleClass('dt-icon-reverse', block.reverseicon === true);
}

// eslint-disable-next-line no-unused-vars
function deviceUpdateHandler(block) {
  var selector = block.mountPoint;
  var idx = block.idx;
  var device = block.device;

  getCustomFunction('getStatus', block, false);
  var $selector = $(selector);
  if (!Object.prototype.hasOwnProperty.call(block, '_dashticzAutoTitle')) {
    // Remember whether CONFIG.js supplied an explicit title. The marker is
    // non-enumerable so editor serialization never writes this runtime state.
    Object.defineProperty(block, '_dashticzAutoTitle', {
      value: typeof block.title === 'undefined',
      enumerable: false,
    });
  }
  if (block._dashticzAutoTitle) {
    // Keep the live Domoticz title out of serialized block definitions.
    Object.defineProperty(block, 'title', {
      value: device.Name,
      writable: true,
      configurable: true,
      enumerable: false,
    });
  }

  //var $div=$selector.find('.block_'+fullidx); //doesn't work for blocks['myblock'] kind of definitions
  var $div = $selector.find('.mh');
  var oldLayoutEditorBlocks = $div.toArray();
  // Domoticz refreshes may replace the complete .mh element. Keep every
  // Layout Editor overlay paired with the block it belongs to, so the editor
  // can transfer both the controls and its internal DOM reference.
  var layoutEditorOverlays = oldLayoutEditorBlocks.map(function (element) {
    return $(element).children('.dle-overlay').detach();
  });

  var width = 4;
  switch (device['SwitchType']) {
    case 'Selector':
      width = 8;
      break;
    case 'Dimmer':
      width = 12;
  }

  if (block) {
    if (
      $(window).width() < 768 &&
      typeof block['width_smartphone'] !== 'undefined'
    ) {
      width = block['width_smartphone'];
    } else if (typeof block['width'] !== 'undefined') {
      width = block['width'];
    }
  }

  $div.data('light', idx); //todo: don't use data('light') to store idx
  if (
    typeof settings['default_columns'] == 'undefined' ||
    parseFloat(settings['default_columns']) == 3
  )
    $div.addClass('col-xs-' + width);
  else if (parseFloat(settings['default_columns']) == 1)
    $div.addClass('col-xs-3');
  else if (parseFloat(settings['default_columns']) == 2)
    $div.addClass('col-xs-4');

  var html = '';

  triggerChange(block);

  html = getCustomFunction('getBlock', block);
  //getCustomFunction 'getBlock' returns undefined in case function getBlock_<idx> is not defined in custom.js
  if (!html) {
    html = handleDevice(block);
  }

  if (html && typeof html === 'string') {
    $div.html(html);
    layoutEditorOverlays.forEach(function ($overlay, index) {
      if ($overlay.length && $div[index]) $($div[index]).append($overlay);
    });
    getBlockClick(block);
  } else {
    $div = $selector.find('.mh'); //$div may not exist anymore. Find the new one.
    var newLayoutEditorBlocks = $div.toArray();

    oldLayoutEditorBlocks.forEach(function (oldBlock, index) {
      var dataId = oldBlock.getAttribute('data-id');
      var newBlock = null;

      if (dataId !== null) {
        newBlock = newLayoutEditorBlocks.find(function (candidate) {
          return candidate.getAttribute('data-id') === dataId;
        });
      }
      if (!newBlock) newBlock = newLayoutEditorBlocks[index];
      if (!newBlock) return;

      var $overlay = layoutEditorOverlays[index];
      if ($overlay && $overlay.length) {
        $(newBlock).addClass('dle-block').append($overlay);
      }

      if (
        oldBlock !== newBlock &&
        typeof DashticzLayoutEditor !== 'undefined' &&
        DashticzLayoutEditor.replaceBlockReference
      ) {
        DashticzLayoutEditor.replaceBlockReference(oldBlock, newBlock);
      }
    });
  }

  if (typeof $div.attr('onclick') !== 'undefined') {
    $div.addClass('hover');
  }

  if ($div.hasClass('hover')) {
    $div.off('touchstart').on('touchstart', function () {
      var $this = $(this);
      $this.addClass('hovered');
      setTimeout(function () {
        $this.removeClass('hovered');
      }, 200);
    });
  }

  $div.removeClass('on off').addClass(function () {
    return getBlockClass(block);
  });
  var storedBlock = Dashticz.mountedBlocks[block.mountPoint];

  if (storedBlock && storedBlock.currentClass != block.addClass) {
    $div.removeClass(storedBlock.currentClass);
    storedBlock.currentClass = block.addClass;
  }
  block.defaultAddClass && $div.addClass(block.defaultAddClass);
  $div.addClass(block.addClass);
  if (storedBlock && storedBlock.currentDeviceStatus != device.deviceStatus) {
    $div.removeClass(storedBlock.currentDeviceStatus);
    storedBlock.currentDeviceStatus = device.deviceStatus;
  }
  $div.addClass(device.deviceStatus);

  if (device.HaveTimeout) $div.addClass('timeout');
  else $div.removeClass('timeout');

  applyBlockTextStyle($div, block);
  applyBlockIconStyle($div, block);
  addBatteryLevel($div, block);
  addAutomationIndicator($div, block);
  triggerStatus(block); //moved the second call to the end to assure that the block has been created in the DOM completely
}

/* Small dot marking a block that has an enabled Automation (Device Rules)
   rule configured for it. Opt out per block via automation_indicator: false. */
function addAutomationIndicator($div, block) {
  $div.find('.automation-indicator').remove();
  if (block.automation_indicator === false) return;
  var active =
    typeof DashticzDeviceRules !== 'undefined' &&
    DashticzDeviceRules &&
    typeof DashticzDeviceRules.hasEnabledRules === 'function' &&
    DashticzDeviceRules.hasEnabledRules(block);
  if (active) $div.append('<i class="automation-indicator"></i>');
}

/*add the battery level indicator*/
function addBatteryLevel($div, block) {
  var device = block.device;
  if (!device) return;
  var $data = $div; //$div.find('.col-data');
  var batteryLevel = device.BatteryLevel;
  if (
    typeof batteryLevel === 'undefined' ||
    batteryLevel > block.batteryThreshold
  )
    return;
  var container = $data.find('.battery-level');
  var html =
    '<i class="battery-level ' +
    batteryLevelIcon(batteryLevel) +
    '"><div class="battery-percentage">' +
    batteryLevel +
    '</div></i>';
  if (!container.length) {
    $data.append(html);
  } else container.replaceWith(html);
}

function batteryLevelIcon(level) {
  var icons = {
    'fas fa-battery-empty': 0,
    'fas fa-battery-quarter': 10,
    'fas fa-battery-half': 35,
    'fas fa-battery-three-quarters': 60,
    'fas fa-battery-full': 90,
  };
  var myLevel = typeof level !== 'undefined' ? level : 255;
  var myIcon = 'fas fa-battery-full';

  Object.keys(icons).forEach(function (key) {
    if (myLevel >= icons[key]) myIcon = key;
  });

  return myIcon;
}

function getBlockClass(block) {
  var addClass = getIconStatusClass(block.device['Status']);
  return addClass;
}

/** Checks whether key indicates a Domoticz device
 *
 * 4 situations:
 *
 *        '123': Normal Domoticz device id as string
 *        '123_1': subdevice 1
 *        's123': group or scene 123
 *        'v123': variable with idx 123
 *
 * @param {string} key - Key identifier to check
 */
function isDomoticzDevice(key) {
  if (typeof key === 'number') {
    return key;
  }
  var idx = parseInt(key);
  if (idx) {
    return idx;
  }
  if (typeof key === 'undefined') {
    return false;
  }
  if (key[0] === 's' || key[0] === 'v') {
    //scene, group or variable
    idx = parseInt(key.slice(1));
    if (idx) {
      return idx;
    }
  }
  return 0;
}

// eslint-disable-next-line no-unused-vars

function formatTemplateString(block, device, valueParam, isTitle) {
  // eslint-disable-next-line no-useless-escape
  var unit = block.unit;
  var format = block.format;
  var decimals = block.decimals;
  var tagRegEx = /<[\w\s="/.':;#?-]+>/gi;
  var valueStr = Dashticz.getProperty(valueParam, device);
  var matches = valueStr.match(tagRegEx);
  var elements = [];

  //todo: see dirty hack below with '<br />'
  if (matches && matches[0] !== '<br />') {
    matches.forEach(function (val) {
      if (val !== '<br />') elements.push(val.replace(/([<,>])+/g, ''));
    });
  }
  /*    if (block.unit && typeof block.unit === 'string') {
            value+=' '+block.unit;
        }*/
  if (elements.length) {
    var blockunits = [];
    if (typeof unit === 'string') {
      blockunits = unit.split(';');
    }
    var cnt = 0;
    for (var d in elements) {
      var deviceValue = device[elements[d]];
      if (
        !isTitle &&
        (format ||
          typeof decimals !== 'undefined' ||
          Dashticz.getProperty(unit, device))
      ) {
        var blockunit = blockunits[cnt] || blockunits[0];
        var current_unit = '';
        if (isNaN(deviceValue)) {
          var valueSplit = deviceValue.split(' ');
          deviceValue = valueSplit[0];
          current_unit = valueSplit[1] || current_unit;
        }
        if (block.scale) {
          deviceValue = parseFloat(deviceValue) * block.scale;
        }
        if (format) {
          deviceValue = number_format(deviceValue, decimals);
        }
        deviceValue += blockunit || current_unit; //no space between value and unit
      }
      valueStr = valueStr.replace('<' + elements[d] + '>', deviceValue);
      cnt++;
    }
  } else {
    //not a template function
    //number_format has been applied already
    //so we only can change the unit, if needed.
    if (!isTitle && block.unit) {
      if (isNaN(valueStr)) {
        valueStr = valueStr.split(' ')[0] || valueStr;
      }
      valueStr += block.unit; //no space between value and unit
    }
  }

  return valueStr;
}
function formatBlockValues(parentBlock) {
  var blockValues = parentBlock.values;
  //  var subidx=1;
  if (!blockValues) return;
  var newBlockValues = [];
  blockValues.forEach(function (block) {
    //    $.extend(block, parentBlock);
    var newBlock = {};
    $.extend(newBlock, block); //, parentBlock); don't use parentBlock: it may contain icon from protoBlock
    //parentBlock may contain a custom icon
    //however, we should use value of block
    if (block.value) newBlock.value = block.value;
    if (block.subidx) newBlock.subidx = block.subidx;
    if (block.idx) newBlock.idx = block.idx; //parentBlock has values with specific idx
    //    if(!newBlock.subidx) newBlock.subidx=subidx;
    //    subidx+=1;
    //    idx = block.idx || parentBlock.idx;
    var device = Domoticz.getAllDevices(newBlock.idx);
    if (newBlock.hideEmpty && !device[newBlock.hideEmpty]) return;
    var value = Dashticz.getProperty(newBlock.value, device);
    //    var title = block.title ? block.title : '';
    newBlock.value = formatTemplateString(block, device, '' + value);
    newBlock.title = formatTemplateString(
      block,
      device,
      newBlock.title || '',
      true
    );
    newBlockValues.push(newBlock);
  });
  return newBlockValues;
}

function getStatusBlock(block) {
  var device = block.device;
  var value = choose(block.value, '');
  var title = choose(block.title, '');
  var image = block.image;
  var icon = block.icon;

  if (block.subtitle)
    switch (block.showsubtitles) {
      case '2':
      case 2:
        value = value + ' (' + block.subtitle + ')';
        break;
      case 1:
      case '1':
      case true:
        title = title + ': ' + block.subtitle;
        break;
      case false:
      case 0:
    }

  if (!value && !title) {
    console.log('No title and no value for block', block.key);
  }

  //todo: this should not be part of blocks I guess. But we've reserved unit already for the 'real' unit for some devices
  /*    if (typeof (blocks[idx]) !== 'undefined' && typeof (blocks[idx]['unit']) !== 'undefined') {
            var unitArray = blocks[idx]['unit'].split(";");
            value = value.replace(unitArray[0], unitArray[1]);
        }*/

  getBlockClick(block, '.block_' + block.key);

  var attr = '';
  if (
    typeof device['Direction'] !== 'undefined' &&
    typeof device['DirectionStr'] !== 'undefined'
  ) {
    attr +=
      ' style="-webkit-transform: rotate(' +
      (device['Direction'] + 180) +
      'deg);-moz-transform: rotate(' +
      (device['Direction'] + 180) +
      'deg);-ms-transform: rotate(' +
      (device['Direction'] + 180) +
      'deg);-o-transform: rotate(' +
      (device['Direction'] + 180) +
      'deg); transform: rotate(' +
      (device['Direction'] + 180) +
      'deg);"';
    var windspeed = device.Data.split(';')[2] / 10;
    if (settings['use_beaufort'] == 1) {
      value = Beaufort(windspeed) + ', ';
    } else {
      value = windspeed + ' m/s, ';
    }
    value += device['Direction'] + '&deg ';
    if (settings['translate_windspeed'] == true) {
      value += TranslateDirection(device['DirectionStr']);
    } else {
      value += device['DirectionStr'];
    }
  }

  var stateBlock = '';
  if (typeof image !== 'undefined')
    stateBlock = iconORimage(block, '', image, 'icon', attr, 4, '');
  else stateBlock = iconORimage(block, icon, '', 'icon', attr, 4, '');

  stateBlock += '<div class="col-xs-8 col-data">';

  if (block.textOn && getIconStatusClass(device.Status) === 'on')
    value = block.textOn;
  if (block.textOff && getIconStatusClass(device.Status) === 'off')
    value = block.textOff;

  // hide_data hides the device's live value, not the (user-configured)
  // title, so it also cancels the title/value swap below - matching
  // getBlockData() (js/blocks.js), the equivalent switch-block renderer.
  if (!titleAndValueSwitch(block) || block['hide_data']) {
    if (hideTitle(block)) {
      if (!block['hide_data']) {
        stateBlock += '<span class="value">' + value + '</span>';
      }
    } else if (block['hide_data']) {
      stateBlock += '<strong class="title">' + title + '</strong>';
    } else {
      stateBlock += '<strong class="title">' + title + '</strong><br />';
      stateBlock += '<span class="value">' + value + '</span>';
    }
  } else {
    if (hideTitle(block)) {
      stateBlock += '<strong class="title">' + value + '</strong>';
    } else {
      stateBlock += '<strong class="title">' + value + '</strong><br />';
      stateBlock += '<span class="value">' + title + '</span>';
    }
  }

  if (showUpdateInformation(block)) {
    stateBlock +=
      '<br /><span class="lastupdate">' +
      moment(device['LastUpdate']).format(settings['timeformat']) +
      '</span>';
  }
  stateBlock += '</div>';
  return stateBlock;
}

function getBlockClick(block, selector) {
  //set selector to set the clickhandler to a specific child instead of all .mh childs.
  //necessary for subdevices.
  var device = block.device;
  var url = block.url; //todo: undocumented feature
  var graph = block.graph;
  //var blockSel = '.block_'+ block.mountPoint.slice(1);
  //   var $div=blockdef.$mountPoint.find('.block_'+blockdef.idx);
  var $div = block.$mountPoint.find(
    typeof selector === 'undefined' ? '.mh' : selector
  );
  if (block.popup) {
    if ($div.length > 0) {
      $div
        .addClass('hover')
        .off('click')
        .on('click', function () {
          DT_function.clickHandler({ block: block });
        });
    }
    return;
  }
  if (url) {
    if ($div.length > 0) {
      $div
        .addClass('hover')
        .off('click')
        .on('click', function () {
          DT_function.clickHandler({ block: block });
        });
    }
  } else if (graph === false) {
    return;
  } else if (typeof device !== 'undefined') {
    if (
      device['SubType'] == 'Percentage' ||
      device['SubType'] == 'Custom Sensor' ||
      device['TypeImg'] == 'counter' ||
      device['Type'] == 'Temp' ||
      device['Type'] == 'Humidity' ||
      device['Type'] == 'Wind' ||
      device['Type'] == 'Rain' ||
      device['Type'] == 'Temp + Humidity' ||
      device['Type'] == 'Temp + Humidity + Baro' ||
      device['SubType'] == 'kWh' ||
      device['SubType'] === 'Lux' ||
      device['SubType'] === 'Solar Radiation' ||
      device['SubType'] === 'Barometer' ||
      device['SubType'] === 'Soil Moisture' ||
      String(device['SubType']).toLowerCase() === 'setpoint' ||
      (/^(setpoint|thermostat)$/i.test(String(device['Type'])) &&
        device['SetPoint'] !== undefined) ||
      graph
    ) {
      $div
        .addClass('hover')
        .off('click')
        .on('click', function () {
          DT_function.clickHandler({ block: block });
        });
    }
  }
}

/**
 * If defaultimage is given, default icon is ignored
 * @param idx
 * @param defaulticon
 * @param defaultimage
 * @param classnames
 * @param attr
 * @param colwidth
 * @param attrcol
 * @returns {string}
 */
function iconORimage(
  block,
  defaulticon,
  defaultimage,
  classnames,
  attr,
  colwidth,
  attrcol
) {
  if (typeof colwidth === 'undefined') colwidth = 4;
  if (typeof attrcol === 'undefined') attrcol = '';
  if (typeof attr === 'undefined') attr = '';
  if (
    typeof block !== 'undefined' &&
    block['icon'] === '' &&
    !defaultimage &&
    !block['image']
  ) {
    // Icon explicitly turned off via the Icon toggle in Device/Widget
    // Config (block.icon === '', not merely undefined/unset - see
    // configwriter.php's "Must write an explicit icon: ''" comments).
    // Falling through to defaulticon or the device type's own
    // iconOn/iconOff (protoBlock, js/blocktypes.js) below would silently
    // reinstate a default icon instead of honoring the toggle - see the
    // $.extend(block, protoBlock, origBlock) merge in getBlock() above,
    // which only overrides the plain `icon` key.
    // Only when there is no image anywhere (defaultimage param or
    // block.image) to fall back on - a device type whose own visual *is*
    // an image (blinds, motion sensor, kodi, ...) keeps showing it; the
    // Icon toggle only ever governs the font-icon slot.
    // Keep the (now empty) .col-icon wrapper rather than omitting it:
    // custom CSS can target/position around this column assuming it's
    // always present (fixed offsets, sibling selectors), and dropping it
    // entirely would silently break that layout the first time this
    // toggle is turned off - see the "icon in de tekst" report.
    return (
      '<div class="col-xs-' + colwidth + ' col-icon" ' + attrcol + '></div>'
    );
  }
  var mIcon = defaulticon;
  var mImage = defaultimage;
  var useImage = false;
  //probably yes
  var device = block.device;
  if (defaultimage) {
    useImage = true;
  }
  var isOn = false;
  if (device && device.Status)
    isOn = getIconStatusClass(device.Status) === 'on';
  if (typeof block !== 'undefined') {
    // Truthy checks, not typeof: getBlockConfig() (js/dashticz.js) resets the
    // *other* of icon/image to '' (still "defined") whenever one is set, so
    // an empty string here means "not set", not "use an empty image". A
    // typeof check would let a defined-but-empty image win over a real icon
    // and render a broken <img> instead of the icon (e.g. group blocks with
    // a custom icon and no image - see js/components/group.js).
    if (block['icon']) {
      mIcon = Dashticz.getProperty(block['icon'], device);
      useImage = false;
    }
    if (block['image']) {
      mImage = Dashticz.getProperty(block['image'], device);
      useImage = true;
    }
  }
  var iconOn = mIcon;
  var iconOff = mIcon;
  var imageOn = mImage;
  var imageOff = mImage;

  if (typeof block !== 'undefined') {
    if (typeof block['iconOn'] !== 'undefined') {
      iconOn = block['iconOn'];
      if (isOn) useImage = false;
    }
    if (typeof block['iconOff'] !== 'undefined') {
      iconOff = block['iconOff'];
      if (!isOn) useImage = false;
    }
    if (typeof block['imageOn'] !== 'undefined') {
      imageOn = block['imageOn'];
      if (isOn) useImage = true;
    }
    if (typeof block['imageOff'] !== 'undefined') {
      imageOff = block['imageOff'];
      if (!isOn) useImage = true;
    }
  }

  mIcon = isOn ? iconOn : iconOff;
  mImage = isOn ? imageOn : imageOff;

  var icon = '<div class="col-xs-' + colwidth + ' col-icon" ' + attrcol + '>';
  if (useImage) {
    icon +=
      '<img src="img/' +
      mImage +
      '" class="' +
      classnames +
      '" ' +
      attr +
      ' />';
  } else {
    icon += '<em class="' + mIcon + ' ' + classnames + '" ' + attr + '></em>';
  }

  icon += '</div>';
  return icon;
}

// eslint-disable-next-line no-unused-vars
function getBlockData(block, textOn, textOff) {
  // this.title = device['Name']; // should be the other way around:
  var title = getBlockTitle(block); //but probably this was set earlier already ...
  var opendiv = '<div class="col-xs-8 col-data">';
  var closediv = '</div>';

  var data = '';

  if (!block['hide_data']) {
    var value = choose(block.textOn, textOn);
    var status = block.device.Status.toLowerCase();
    if (
      status == 'off' ||
      status == 'closed' ||
      status == 'normal' ||
      status == 'locked' ||
      status == 'no motion' ||
      (status == '' && block.device['InternalState'] == 'off')
    ) {
      value = choose(block.textOff, textOff);
    }
    if (status === 'mixed') {
      value = choose(block.textmixed, language.switches.state_mixed || 'Mixed');
    }

    if (titleAndValueSwitch(block)) {
      title = value;
      value = getBlockTitle(block);
    }

    data =
      '<br /><span class="state state-pill ' +
      getIconStatusClass(block.device.Status) +
      '">' +
      value +
      '</span>';
  }
  data = '<strong class="title">' + title + '</strong>' + data; //Attach data part behind title

  if (showUpdateInformation(block)) {
    data +=
      '<br /><span class="lastupdate">' +
      moment(block.device['LastUpdate']).format(settings['timeformat']) +
      '</span>';
  }

  return opendiv + data + closediv;
}

function titleAndValueSwitch(block) {
  return block.switch;
}

function hideTitle(block) {
  if (block.hide_title) return true;
  var title = getBlockTitle(block);
  return title === 0 || title === '';
}

function showUpdateInformation(block) {
  return (
    (settings['last_update'] &&
      (typeof block['last_update'] === 'undefined' || block['last_update'])) ||
    (!settings['last_update'] &&
      typeof block['last_update'] !== 'undefined' &&
      block['last_update'])
  );
}

function TranslateDirection(directionstr) {
  directionstr = 'direction_' + directionstr;
  return language['wind'][directionstr];
}

/**
 * Calculate windspeed in meters per second to Beaufort
 * @param windSpeed in m/s
 * @returns number Wind speed in Bft
 */

function toBeaufort(windSpeed) {
  windSpeed = Math.abs(windSpeed);
  if (windSpeed <= 0.2) {
    return 0;
  }
  if (windSpeed <= 1.5) {
    return 1;
  }
  if (windSpeed <= 3.3) {
    return 2;
  }
  if (windSpeed <= 5.4) {
    return 3;
  }
  if (windSpeed <= 7.9) {
    return 4;
  }
  if (windSpeed <= 10.7) {
    return 5;
  }
  if (windSpeed <= 13.8) {
    return 6;
  }
  if (windSpeed <= 17.1) {
    return 7;
  }
  if (windSpeed <= 20.7) {
    return 8;
  }
  if (windSpeed <= 24.4) {
    return 9;
  }
  if (windSpeed <= 28.4) {
    return 10;
  }
  if (windSpeed <= 32.6) {
    return 11;
  }
  return 12;
}

/**
 * Calculate windspeed in meters per second to Beaufort
 * @param windSpeed in m/s
 * @returns string Wind speed in Bft
 */
function Beaufort(windSpeed) {
  return toBeaufort(windSpeed) + ' Bft';
}

function triggerStatus(block) {
  //keyed per block: two blocks for the same device must both see the change
  var idx = (block.mountPoint || '') + '_' + block.idx;
  var device = block.device;
  var value = device.LastUpdate;
  getCustomFunction('getStatus', block, true);

  if (typeof onOffstates[idx] !== 'undefined' && value !== onOffstates[idx]) {
    onOffHandling(block, getIconStatusClass(device['Status']));
  }
  onOffstates[idx] = value;
}

/*
function capitalizeFirstLetter(string) {
  return string.charAt(0).toUpperCase() + string.slice(1);
}
*/

function onOffHandling(block, status) {
  var _status = capitalizeFirstLetter(status);
  if (block['playsound' + _status]) {
    playAudio(block['playsound' + _status]);
  }
  if (block['speak' + _status]) {
    speak(block['speak' + _status]);
  }
  if (block['message' + _status]) {
    infoDevicsSwitch(block['message' + _status]);
  }
  if (block['gotoslide' + _status]) {
    toSlide(block['gotoslide' + _status] - 1);
    disableStandby();
  }
  if (block['openpopup' + _status]) {
    DT_function.clickHandler(block, block['openpopup' + _status]);
  }
}

// eslint-disable-next-line no-unused-vars
function triggerChange(block) {
  var idx = block.mountPoint;
  var device = block.device;
  var value = device.LastUpdate;
  var $div = block.$mountPoint.find('.mh');

  if (typeof oldstates[idx] !== 'undefined' && value !== oldstates[idx]) {
    //disableStandby();
    getCustomFunction('getChange', block, true);

    if (block['flash']) {
      var flash_value = block['flash'];
      if (flash_value > 0) {
        $div
          .stop()
          .addClass('blockchange', flash_value)
          .removeClass('blockchange', flash_value);
      }
    }

    onOffHandling(block, '');
  }
  oldstates[idx] = value;
}

function setDefaultImage(block) {
  var deviceImages = {
    Fan: 'fan.png',
    Heating: 'heating.png',
  };
  var defaultImage;
  if (block && block.device && block.device.Image)
    defaultImage = deviceImages[block.device.Image];
  if (defaultImage && !block.image) block.image = defaultImage;
}

function handleDevice(block) {
  setDefaultImage(block);
  block.protoBlock = getBlockTypesBlock(block);
  if (block.values && !block.single_line && !block.joinsubblocks) {
    block.multi_line = choose(block.multi_line, true);
  }
  var handler = choose(block.handler, block.protoBlock.handler);
  if (handler) {
    return handler(block);
  }

  createBlocks(block);
}

/*exported postHookLux */
var LUX_SLIDER_MAX = 2500;
// Bend of the logarithmic curve: below this lux value the curve is nearly
// linear; a larger value keeps low lux values closer to the start of the arc
var LUX_SLIDER_KNEE = 100;

/**
 * Appends a read-only sun arc to a lux block. The sun moves along the arc
 * with the current lux value (logarithmic scale 0 - LUX_SLIDER_MAX, values above
 * the maximum are clamped).
 * @param {object} block
 */
function postHookLux(block) {
  var lux = parseFloat(block.device && block.device['Data']);
  if (isNaN(lux)) return;
  // Logarithmic scale: 0 lux at the far left, LUX_SLIDER_MAX at the far right
  var fraction = Math.min(
    Math.max(
      Math.log(1 + lux / LUX_SLIDER_KNEE) /
        Math.log(1 + LUX_SLIDER_MAX / LUX_SLIDER_KNEE),
      0
    ),
    1
  );
  // Half circle from (10,58) to (110,58) around (60,58), radius 50. The sun
  // sits on the arc at the position that belongs to the current lux value.
  var angle = Math.PI * fraction;
  var sunX = Math.round((60 - 50 * Math.cos(angle)) * 10) / 10;
  var sunY = Math.round((58 - 50 * Math.sin(angle)) * 10) / 10;
  var arc = 'M10 58 A50 50 0 0 1 110 58';
  var gradId = 'luxgrad_' + String(block.key).replace(/\W/g, '_');
  var html =
    '<div class="lux-slider"><div class="lux-arc"><svg viewBox="0 0 120 66" focusable="false">' +
    '<defs><linearGradient id="' +
    gradId +
    '" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="110" y2="0">' +
    '<stop offset="0" stop-color="#6b7686"/>' +
    '<stop offset="0.15" stop-color="#8fa3bf"/>' +
    '<stop offset="0.4" stop-color="#e8dc8c"/>' +
    '<stop offset="0.65" stop-color="#ffd600"/>' +
    '<stop offset="1" stop-color="#ffb300"/></linearGradient>' +
    '<filter id="' +
    gradId +
    '_glow" x="-100%" y="-100%" width="300%" height="300%">' +
    '<feGaussianBlur stdDeviation="3"/></filter></defs>' +
    '<path class="lux-arc-track" d="' +
    arc +
    '" pathLength="100"/>' +
    '<path class="lux-arc-fill" d="' +
    arc +
    '" pathLength="100" stroke="url(#' +
    gradId +
    ')" stroke-dasharray="' +
    Math.round(fraction * 1000) / 10 +
    ' 200"/>' +
    '<circle class="lux-arc-glow" cx="' +
    sunX +
    '" cy="' +
    sunY +
    '" r="9" filter="url(#' +
    gradId +
    '_glow)"/>' +
    '<circle class="lux-arc-sun" cx="' +
    sunX +
    '" cy="' +
    sunY +
    '" r="5.5"/>' +
    '</svg>' +
    '<div class="lux-arc-value"></div></div></div>';
  var $block = block.$mountPoint.find('[data-id="' + block.key + '"]');
  // The value moves from the text column into the middle of the arc
  var $value = $block.find('.col-data .value').first();
  $block.addClass('lux-has-slider').append(html);
  if ($value.length) {
    $block.find('.lux-arc-value').text($value.text());
    $block.addClass('lux-has-value');
  }
}

/*exported postHookLogitechMediaServer */
function postHookLogitechMediaServer(block) {
  var device = block.device;
  var html = '';
  html += '<div>';
  html +=
    '<a href="javascript:controlLogitech(' +
    device['idx'] +
    ',\'Rewind\');"><em class="fas fa-arrow-circle-left fa-small"></em></a> ';
  html +=
    '<a href="javascript:controlLogitech(' +
    device['idx'] +
    ',\'Stop\');"><em class="fas fa-stop-circle fa-small"></em></a> ';
  if (device['Status'] === 'Playing') {
    html +=
      '<a href="javascript:controlLogitech(' +
      device['idx'] +
      ',\'Pause\');"><em class="fas fa-pause-circle fa-small"></em></a> ';
  } else {
    html +=
      '<a href="javascript:controlLogitech(' +
      device['idx'] +
      ',\'Play\');"><em class="fas fa-play-circle fa-small"></em></a> ';
  }
  html +=
    '<a href="javascript:controlLogitech(' +
    device['idx'] +
    ',\'Forward\');"><em class="fas fa-arrow-circle-right fa-small"></em></a>';
  html += '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;';
  html +=
    '<a href="javascript:controlLogitech(' +
    device['idx'] +
    ',\'VolumeDown\');"><em class="fas fa-minus-circle fa-small"></em></a>';
  html += '&nbsp;';
  html +=
    '<a href="javascript:controlLogitech(' +
    device['idx'] +
    ',\'VolumeUp\');"><em class="fas fa-plus-circle fa-small"></em></a>';
  html += '</div>';
  html += '</div>';
  block.$mountPoint.find('.col-data').append(html);
}

function getJoinValuesSeperator(block) {
  if (typeof block.joinsubblocks === 'string') return block.joinsubblocks;
  if (block.single_line) return '/ ';
  if (block.multi_line) return '<br/>';
}

function selectBlockValues(parentBlock) {
  var blockValues = parentBlock.values;
  if (!blockValues) return;
  if (parentBlock.showvalues) {
    //showvalues contains a list of subidx devices to show
    var selectedBlockValues = [];
    parentBlock.showvalues.forEach(function (value) {
      var obj = blockValues[value - 1];
      if (typeof obj === 'object') selectedBlockValues.push(obj);
    });
    blockValues = selectedBlockValues;
  }
  var filteredBlockValues = blockValues.filter(function (blockValue) {
    return !(
      blockValue.hideEmpty &&
      !isDefined(parentBlock.device[blockValue.hideEmpty])
    );
  });

  var seperator = getJoinValuesSeperator(parentBlock);
  if (seperator) {
    var value = filteredBlockValues
      .map(function (blockValue) {
        var localValue = blockValue.value;
        var showsubtitles = choose(
          parentBlock.showsubtitles,
          blockValue.showsubtitles
        );
        if (blockValue.subtitle) {
          if (showsubtitles === 2)
            return localValue + ' (' + blockValue.subtitle + ')';
          if (showsubtitles) return blockValue.subtitle + ': ' + localValue;
          return localValue;
        } else return localValue;
      })
      .join(seperator);
    parentBlock.value = value;
    return; //values must become undefined
  }
  return filteredBlockValues;
}

/**
 * A block with values from several devices shows one graph with all of them
 * when clicked (for instance a temperature and its setpoint), instead of only
 * the graph of the main device. A popup that was configured explicitly wins.
 */
function setMultiDevicePopup(block) {
  if (!block.values || block.popup || block.url || block.graph === false)
    return;
  var allDevices = Domoticz.getAllDevices();
  var idxs = [];
  [block.idx]
    .concat(
      block.values.map(function (value) {
        return value.idx;
      })
    )
    .forEach(function (idx) {
      var device = idx && allDevices[idx];
      if (device && !device.SwitchType && idxs.indexOf(idx) === -1)
        idxs.push(idx);
    });
  if (idxs.length > 1)
    block.popup = { devices: idxs, key: block.key + '_popup' };
}

function createBlocks(origBlock) {
  /* I assume this function gets called once per block
  // That means we first have to remove the previous content
  //
  */

  //Four situations:
  // 1. block.values (protoBlock.value and protoBlock.values will be ignored)
  // 2. block.value (block.values and protoBlock.values will be ignored)
  // 3. protoBlock.values
  // 4. protoBlock.value

  var protoBlock = origBlock.protoBlock;
  var block = {};

  //default should be like this:
  $.extend(block, protoBlock, origBlock);
  //Note: protoBlock may contain an icon, while protoBlock.values also contain icons.
  //Protoblock.values.icons have priority
  //while origBlock.icon has priority above protoblock.values.icons
  //So I think protoBlock.values should be extended with origBlock to get the icon right.
  //Note: if origBlock contains a value parameter it will overwrite all values.value
  //That is ok

  if (protoBlock.values && !origBlock.values) {
    block.values = protoBlock.values.map(function (value) {
      var newValue = {};
      $.extend(newValue, value, origBlock);
      return newValue;
    });
  }

  //if protoBlock has values, then these values already have been extended with protoblock in blocktypes.js
  //however, this is not the case for values of origBlock:
  if (origBlock.values) {
    var subidx = 1;
    block.values = origBlock.values.map(function (value) {
      var newValue = { subidx: subidx };
      $.extend(newValue, protoBlock, origBlock, value);
      subidx += 1;
      return newValue;
    });
  }
  //the code above also is correct when origBlock uses values with different idx

  //the idea is that at this moment block.values is always correct, and has been expanded.
  if (origBlock.subidx && block.values) {
    var newBlock = {};
    $.extend(newBlock, origBlock, block.values[origBlock.subidx - 1]); //added origBlock, to keep $mountPoint
    newBlock.values = undefined;
    //if block.subidx exists then don't look at block.values anymore!
    block = newBlock;
  }

  //Now handle all cases when value has been defined.
  //protoBlock, inluding value, already has been extended into protoBlock.values, so that should be ok.
  //In case origBlock contains value, and origBlock doesn't contain values, then remove values
  //because protoBlock may contain values which shall be overruled by origBlock.value
  if (origBlock.value && !origBlock.values) block.values = undefined;

  var device = Domoticz.getAllDevices(block.idx);
  block.device = device;
  if (block.value)
    block.value = formatTemplateString(block, device, block.value); //there should always be a block.value
  if (block.title)
    block.title = formatTemplateString(block, device, block.title, true);
  block.values = formatBlockValues(block);
  setMultiDevicePopup(block);
  block.values = selectBlockValues(block);
  block.$mountPoint.html(''); //it would be better for performance to add all changes at once.

  var blockValues = block.values;
  if (blockValues)
    blockValues.forEach(function (blockValue) {
      createSingleBlock(blockValue, false, true);
    });
  else createSingleBlock(block, block.multi_line || block.single_line, false);
  var postHook = protoBlock.postHook;
  if (postHook) postHook(block);
}

function createSingleBlock(block, asMultiLine, hasSubidx) {
  if (Dashticz.getProperty(block.hidden, block.device)) return;
  var key = block.key;
  if (hasSubidx) {
    key += '_' + block.subidx;
    block.key = key;
    $.extend(block, blocks[key]);
  }
  var multiline = asMultiLine ? ' multiline' : '';
  var html =
    '<div data-id="' +
    key +
    '" class="mh transbg dt_block block_' +
    key +
    multiline +
    ' col-xs-' +
    (block.width || 4) +
    '"/>';
  block.$mountPoint.append(html);

  triggerStatus(block);
  triggerChange(block);

  html = getStatusBlock(block);

  block.$mountPoint
    .find('[data-id="' + key + '"]')
    .html(html)
    .addClass(block.addClass)
    .addClass(block.defaultAddClass);
}

// eslint-disable-next-line no-unused-vars
function loadMaps(b, map) {
  if (typeof map.link !== 'undefined') {
    map['url'] = map.link;
    $('body').append(
      DT_function.createModalDialog('', 'trafficmap_frame_' + b, map)
    );
  }

  var key = 'UNKNOWN';
  if (typeof map.key !== 'undefined') key = map.key;

  var width = 12;
  if (typeof map.width !== 'undefined') width = map.width;
  var html = '';
  if (typeof map.link !== 'undefined')
    html =
      '<div class="col-xs-' +
      width +
      ' mh hover swiper-no-swiping transbg block_trafficmap" data-toggle="modal" data-target="#trafficmap_frame_' +
      b +
      '" onclick="setSrc(this);" ';
  else
    html =
      '<div class="col-xs-' +
      width +
      ' mh swiper-no-swiping transbg block_trafficmap" ';
  if (typeof map.height !== 'undefined')
    html += ' style="height:' + map.height + 'px !important;"';
  html += '>';
  html +=
    '<div id="trafficmap_' +
    b +
    '" data-id="maps.' +
    key +
    '" class="trafficmap"></div>';
  html += '</div>';
  setTimeout(function () {
    showMap('trafficmap_' + b, map);
  }, 1000);
  return html;
}

// eslint-disable-next-line no-unused-vars
function getAllDevicesHandler(value) {
  alldevices = Domoticz.getAllDevices();
  $('.solar').remove();
  $('.sunrise').html(alldevices['_Sunrise']);
  $('.sunset').html(alldevices['_Sunset']);

  $('div.newblocks.plugins, div.newblocks.domoticz').html('');

  if (typeof afterGetDevices === 'function') afterGetDevices();
}

// eslint-disable-next-line no-unused-vars
function getDevices(override) {
  Domoticz.update();
}

function b64_to_utf8(str) {
  // Not valid base64 or UTF-8: show the text as it is instead of failing.
  try {
    return new TextDecoder().decode(
      Uint8Array.from(window.atob(str), function (c) {
        return c.charCodeAt(0);
      })
    );
  } catch (e) {
    return String(str);
  }
}

function infoDevicsSwitch(msg) {
  $('body').append(
    '<div class="update">&nbsp;&nbsp;' + msg + '&nbsp;&nbsp;</div>'
  );
  setTimeout(function () {
    $('.update').fadeOut();
  }, 10000);
}

function speak(textToSpeak) {
  if (!window.speechSynthesis) return;
  var newUtterance = new SpeechSynthesisUtterance();
  newUtterance.text = textToSpeak;
  newUtterance.lang = settings['speak_lang'];
  window.speechSynthesis.speak(newUtterance);
}

/* Plays a playsound/playsoundOn/playsoundOff file with the browser's own
   audio element. As before (ion.sound) the configured extension is tried
   first and then the other formats in the sounds folder (mp3, ogg, aac),
   and a sound that is still playing restarts instead of playing twice. */
var audioPlayers = {};
function playAudio(file) {
  var match = String(file).match(/^(.*?)(?:\.([a-z0-9]+))?(\?.*)?$/i);
  var base = match[1];
  var given = (match[2] || '').toLowerCase();
  var extensions = ['mp3', 'ogg', 'aac', 'mp4', 'wav'];
  if (given) {
    extensions = [given].concat(
      extensions.filter(function (ext) {
        return ext !== given;
      })
    );
  }
  var player = audioPlayers[file];
  if (!player) {
    player = audioPlayers[file] = { audio: new Audio(), ext: 0 };
    player.audio.preload = 'auto';
    player.audio.addEventListener('error', function () {
      player.ext++;
      if (player.ext < extensions.length) {
        player.audio.src = base + '.' + extensions[player.ext];
        play();
      } else {
        console.warn('Unable to play sound ' + file);
      }
    });
    player.audio.src = base + '.' + extensions[0];
  }
  function play() {
    var result = player.audio.play();
    if (result && typeof result.catch === 'function') {
      result.catch(function (error) {
        // NotAllowedError: the browser blocks sound before the first click.
        if (error && error.name !== 'AbortError') console.warn(error.message);
      });
    }
  }
  player.audio.pause();
  try {
    player.audio.currentTime = 0;
  } catch (e) {
    // not loaded yet
  }
  play();
}

function showMap(mapid, map) {
  if (
    typeof settings['gm_api'] == 'undefined' ||
    settings['gm_api'] == '' ||
    settings['gm_api'] == 0
  ) {
    console.log('Please, set Google Maps API KEY!');
    infoMessage('Info:', 'Please, set Google Maps API KEY!', 8000);
    return;
  }
  if (typeof map !== 'undefined') {
    map = new google.maps.Map(document.getElementById(mapid), {
      zoom: map.zoom,
      center: {
        lat: map.latitude,
        lng: map.longitude,
      },
    });
  } else {
    map = new google.maps.Map(document.getElementById(mapid), {
      zoom: parseFloat(settings['gm_zoomlevel']),
      center: {
        lat: parseFloat(settings['gm_latitude']),
        lng: parseFloat(settings['gm_longitude']),
      },
    });
  }

  var transitLayer = new google.maps.TrafficLayer();
  transitLayer.setMap(map);
}

function getSecurityBlock(block) {
  //todo: rewrite

  var device = block.device;
  if (block.protected || device.Protected)
    return getProtectedSecurityBlock(block);
  var html = '';
  if (device['Status'] === 'Normal')
    html += iconORimage(block, 'fas fa-shield-alt', '', 'off icon', '', 2);
  else html += iconORimage(block, 'fas fa-shield-alt', '', 'on icon', '', 2);

  var secPanelicons =
    settings['security_button_icons'] === true ||
    settings['security_button_icons'] === 1 ||
    settings['security_button_icons'] === '1'
      ? true
      : false;
  var da = 'default';
  var ah = 'default';
  var aa = 'default';
  var disarm = language.switches.state_disarm;
  var armhome = language.switches.state_armhome;
  var armaway = language.switches.state_armaway;

  if (secPanelicons === true) {
    disarm =
      '<i class="fas fa-unlock" title="' +
      language.switches.state_disarm +
      '"></i>';
    armhome =
      '<i class="fas fa-home" title="' +
      language.switches.state_armhome +
      '"></i>';
    armaway =
      '<i class="fas fa-home" title="' +
      language.switches.state_armaway +
      '"></i><i class="fas fa-person-walking"></i>';
  }
  if (device['Status'] === 'Normal') {
    da = 'warning';
    if (secPanelicons === false) disarm = language.switches.state_disarmed;
    else
      disarm =
        '<i class="fas fa-unlock" title="' +
        language.switches.state_disarmed +
        '"></i>';
  }
  if (device['Status'] === 'Arm Home') {
    ah = 'danger';
    if (secPanelicons === false) armhome = language.switches.state_armedhome;
    else
      armhome =
        '<i class="fas fa-home" title="' +
        language.switches.state_armedhome +
        '"></i>';
  }
  if (device['Status'] === 'Arm Away') {
    aa = 'danger';
    if (secPanelicons === false) armaway = language.switches.state_armedaway;
    else
      armaway =
        '<i class="fas fa-home" title="' +
        language.switches.state_armaway +
        '"></i><i class="fas fa-walking"></i>';
  }
  if (device['Type'] === 'Security') {
    html += '<div class="col-xs-8 col-data" style="width: calc(100% - 50px);">';
    html += '<strong class="title">' + block.title + '</strong><br />';
    html += '<div class="btn-group" data-toggle="buttons">';
    html += '<label class="btn btn-' + da + '" onclick="enterCode(0)">';
    html +=
      '<input type="radio" name="options" autocomplete="off" value="Normal" checked>' +
      disarm;
    html += '</label>';
    html += '<label class="btn btn-' + ah + '" onclick="enterCode(1)">';
    html +=
      '<input type="radio" name="options" autocomplete="off" value="Arm Home" checked>' +
      armhome;
    html += '</label>';
    html += '<label class="btn btn-' + aa + '" onclick="enterCode(2)">';
    html +=
      '<input type="radio" name="options" autocomplete="off" value="Arm Away" checked>' +
      armaway;
    html += '</label>';
    html += '</div>';
    html += '</div>';
  }
  return html;
}

function getProtectedSecurityBlock(block) {
  var defaultSettings = {
    Normal: {
      iconOff: 'fas fa-shield-alt',
    },
    Alarm: {
      imageOn: 'alarm.png',
    },
    'Arm Home': {
      icon: 'fas fa-home',
    },
    'Arm Away': {
      icon: 'fas fa-walking',
    },
  };

  var secBlock = defaultSettings[block.device.Status] || {
    icon: 'fas fa-shield-alt',
  };
  secBlock.value = block.device.Status;
  $.extend(secBlock, block);
  // deviceUpdateHandler's auto-derived title (device.Name) is defined
  // non-enumerable so it never gets serialized into CONFIG.js - but that
  // also means $.extend()/for...in above silently drop it, leaving the
  // title blank whenever the device has no explicit title of its own.
  secBlock.title = getBlockTitle(block);
  return getStatusBlock(secBlock);
}

function getBlockTitle(block) {
  return choose(
    block.title,
    block.protoBlock && block.protoBlock.title,
    block.device && block.device.Name
  );
}

/**
 * Idx of a text device with the "now playing" info for a selector block.
 * Configure it with block.nowplayingidx. The Lyrion Music Server plugin
 * control selector (levels Off|Pause|Play|Stop, name ending with "Control")
 * and favorites selector (name ending with "Favorites") are detected
 * automatically: their sibling "Track" device is used.
 * @param {object} block
 * @returns {number|undefined}
 */
// eslint-disable-next-line no-unused-vars
function getNowPlayingIdx(block) {
  var device = block && block.device;
  if (!device || device.SwitchType !== 'Selector') return undefined;
  if (block.nowplayingidx === false || block.nowPlayingIdx === false)
    return undefined;
  if (block.nowplayingidx || block.nowPlayingIdx)
    return block.nowplayingidx || block.nowPlayingIdx;
  if (typeof device.HardwareID === 'undefined') return undefined;
  var names = String(device.LevelNames || '');
  if (Domoticz.info && Domoticz.info.levelNamesEncoded && names)
    names = b64_to_utf8(names);
  var name = String(device.Name || '');
  var isControl = names === 'Off|Pause|Play|Stop' && / Control$/.test(name);
  var isFavorites = / Favorites$/.test(name) && names.indexOf('Select|') === 0;
  if (!isControl && !isFavorites) return undefined;
  var wanted = name.replace(/ (Control|Favorites)$/, ' Track');
  var all = Domoticz.getAllDevices();
  for (var key in all) {
    var d = all[key];
    if (
      d &&
      d.HardwareID === device.HardwareID &&
      d.Name === wanted &&
      d.SubType === 'Text'
    )
      return d.idx;
  }
  return undefined;
}

/**
 * Artist and title of a Domoticz text device (which may contain HTML).
 * @param {number|string} idx
 * @returns {string} escaped HTML with "artist - title"
 */
function nowPlayingHtml(idx) {
  var device = Domoticz.getAllDevices(idx);
  if (!device || !device.Data) return '';
  var text = new DOMParser().parseFromString(
    String(device.Data).replace(/<br\s*\/?>/gi, '\n'),
    'text/html'
  ).body.textContent;
  // Lines: station, artist, title. Show only "artist - title" on one line.
  var lines = text
    .split('\n')
    .map(function (line) {
      return line.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').trim();
    })
    .filter(Boolean);
  if (lines.length >= 3) lines.shift();
  var line = lines.join(' - ');
  return line
    ? '<div class="selector-nowplaying">' +
        $('<div>').text(line).html() +
        '</div>'
    : '';
}

/**
 * When the current level is the hidden off level (e.g. no favorite is
 * playing), return its name as hidden, disabled placeholder option, so the
 * dropdown doesn't show the first real level as if it were active.
 */
/**
 * Album cover from Lyrion for a selector block with block.nowplayingcover:
 * the key of an existing lms block, or an object {server, port, player,
 * username, password}. Returns the <img> column that replaces the icon, or ''
 * while no cover is known. The cover is fetched through the LMS bridge and
 * the block is redrawn when it arrives.
 * @param {object} block
 * @param {number|undefined} nowPlayingIdx
 * @returns {string}
 */
function nowPlayingCoverHtml(block, nowPlayingIdx) {
  var cfg = block.nowplayingcover;
  if (typeof cfg === 'string') cfg = blocks[cfg];
  if (!cfg || !cfg.server || !cfg.player || typeof DT_lms_api === 'undefined')
    return '';
  var device = nowPlayingIdx && Domoticz.getAllDevices(nowPlayingIdx);
  var playing = block.device && block.device.Status !== 'Off';
  var key = playing && device ? String(device.Data || '') : '';
  var state = block._nowPlayingCover;
  if (!state || state.key !== key) {
    state = { key: key, dataUrl: '' };
    Object.defineProperty(block, '_nowPlayingCover', {
      value: state,
      writable: true,
      configurable: true,
      enumerable: false,
    });
    if (key)
      DT_lms_api.cover(cfg, cfg.player, '', '')
        .then(function (dataUrl) {
          if (block._nowPlayingCover !== state || !dataUrl) return;
          state.dataUrl = dataUrl;
          deviceUpdateHandler(block);
        })
        .catch(function () {});
  }
  if (!state.dataUrl) return '';
  return (
    '<div class="col-xs-4 col-icon"><img class="selector-cover" alt="" src="' +
    state.dataUrl.replace(/"/g, '') +
    '"></div>'
  );
}

function selectorPlaceholderOption(device, nameValues) {
  if (
    parseFloat(device['Level']) === 0 &&
    device['LevelOffHidden'] === true &&
    nameValues.length &&
    nameValues[0].value === 0
  )
    return (
      '<option value="0" selected disabled hidden>' +
      nameValues[0].name +
      '</option>'
    );
  return '';
}

/* Selector Switch with a now playing text device (see getNowPlayingIdx): the idx of a text device that
   describes what a media player is playing, one item per line separated by
   <br> (for example the Track device of the Lyrion Music Server plugin).
   A pulldown selector selects the level named after the radio station in that
   text, a button selector shows the text below its buttons. */
function getNowPlayingLines(block) {
  if (!getNowPlayingIdx(block)) return [];
  var source = Domoticz.getAllDevices(getNowPlayingIdx(block));
  return String((source && source.Data) || '')
    .split(/<br\s*\/?>/i)
    .filter(function (line) {
      return getPlainText(line) !== '';
    });
}

function getPlainText(html) {
  var text = String(html);
  var previous;
  do {
    previous = text;
    text = text.replace(/<[^>]*>/g, '');
  } while (text !== previous);
  return text
    .replace(/&#(x?)([0-9a-f]+);/gi, function (match, hex, code) {
      var point = parseInt(code, hex ? 16 : 10);
      return point <= 0x10ffff ? String.fromCodePoint(point) : match;
    })
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();
}

/* Whether a level name and a station name mean the same station. The shorter
   one has to be the start of the longer one, up to a word boundary, so that
   "Radio 1" does not match "Radio 10". Level names of 25 characters or more
   may be cut off in the middle of a word. */
function isSameStation(levelName, station) {
  var name = levelName.trim().toLowerCase();
  var playing = station.trim().toLowerCase();
  if (!name || !playing) return false;
  if (name.length >= 25 && playing.indexOf(name) === 0) return true;
  var shortest = name.length <= playing.length ? name : playing;
  var longest = shortest === name ? playing : name;
  return (
    longest.indexOf(shortest) === 0 &&
    !/[a-z0-9]/.test(longest.charAt(shortest.length))
  );
}

/* Which entry a pulldown selector with nowPlayingIdx has to show: the value of
   a level, or a label when the station that is playing is not one of them. */
function getNowPlayingSelection(block, levels) {
  var current = parseFloat(block.device.Level);
  var line = getNowPlayingLines(block)[0] || '';
  var plain = getPlainText(line);
  // U+1F4FB (radio) marks a station line, U+1F514 (bell) a server notice.
  if (plain.indexOf('\uD83D\uDD14') === 0) return { value: current };
  var isStation = plain.indexOf('\uD83D\uDCFB') === 0;
  var station = plain.replace(/^(\uD83D\uDCFB|\s)+/, '');
  var matches = levels.filter(function (level) {
    return level.value > 0 && isSameStation(level.name, station);
  });
  var match =
    matches.find(function (level) {
      return level.value * 10 === current;
    }) || (matches.length === 1 ? matches[0] : undefined);
  if (match) return { value: match.value * 10 };
  if (isStation) return { label: station };
  return { value: current };
}

function escapeSelectorText(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* The level a pulldown selector has to show as selected. Only a selector with
   nowPlayingIdx can get a disabled extra entry, and only while none of its
   levels is the selected one: otherwise the browser shows the first level as
   if that one was playing. */
function getDropdownSelection(block, nameValues) {
  var device = block.device;
  var current = parseFloat(device.Level);
  if (!getNowPlayingIdx(block))
    return {
      value: current,
      extraOption: selectorPlaceholderOption(device, nameValues),
    };
  var shownLevels = nameValues.filter(function (nv) {
    return nv.value > 0 || !device.LevelOffHidden;
  });
  var selection = getNowPlayingSelection(block, shownLevels);
  var hasLevel = shownLevels.some(function (nv) {
    return nv.value * 10 === selection.value;
  });
  return {
    value: selection.value,
    extraOption: hasLevel
      ? ''
      : '<option value="" selected disabled>' +
        escapeSelectorText(selection.label || '-') +
        '</option>',
  };
}

function getSelectorSwitch(block) {
  var device = block.device;
  var html = '';
  var nameValues;
  var nowPlayingIdx = getNowPlayingIdx(block);
  var nowPlaying = nowPlayingIdx ? nowPlayingHtml(nowPlayingIdx) : '';
  if (
    typeof device['LevelActions'] !== 'undefined' &&
    device['LevelNames'] !== ''
  ) {
    var names = Domoticz.info.levelNamesEncoded
      ? b64_to_utf8(device['LevelNames'])
      : device['LevelNames'];

    nameValues = names.split('|').map(function (name, idx) {
      return {
        name: name,
        value: idx,
      };
    });

    if (block.sortOrder) {
      nameValues.sort(function (a, b) {
        return a.name.localeCompare(b.name) * block.sortOrder;
      });
    }

    var coverHtml = nowPlayingCoverHtml(block, nowPlayingIdx);
    if (coverHtml) html += coverHtml;
    else if (device['Status'] === 'Off')
      html += iconORimage(
        block,
        'far fa-lightbulb',
        block.image,
        getIconStatusClass(device['Status']) + ' icon'
      );
    else
      html += iconORimage(
        block,
        'fas fa-lightbulb',
        block.image,
        getIconStatusClass(device['Status']) + ' icon'
      );

    if (
      typeof device['SelectorStyle'] !== 'undefined' &&
      device['SelectorStyle'] == 1
    ) {
      block.$mountPoint
        .find('.mh')
        .removeClass('dt-selector-compact ' + SELECTOR_LAYOUT_CLASSES);
      html += '<div class="col-xs-8 col-data">';
      if (!hideTitle(block))
        html += '<strong class="title">' + block.title + '</strong><br />';
      var selection = getDropdownSelection(block, nameValues);
      html += '<select name="selector-level">';
      html += selection.extraOption;
      // No placeholder "Select..." option here on purpose: a Selector
      // Switch's dropdown is meant to show only its own real levels (a
      // device's own hidden/off level already stays out via LevelOffHidden
      // below) - an extra generic placeholder above them just read as a
      // second, redundant "please choose" row alongside it.
      for (var idx in nameValues) {
        var nv = nameValues[idx];
        if (
          parseFloat(nv.value) > 0 ||
          (nv.value == 0 &&
            (typeof device['LevelOffHidden'] == 'undefined' ||
              device['LevelOffHidden'] === false))
        ) {
          var s = '';
          if (nv.value * 10 === selection.value) s = 'selected';
          html +=
            '<option value="' +
            nv.value * 10 +
            '" ' +
            s +
            '>' +
            nv.name +
            '</option>';
        }
      }
      html += '</select>';
      html += '</div>';
      block.$mountPoint
        .find('.mh')
        .off('change')
        .on('change', 'select', function () {
          slideDevice(block, $(this).val());
        });
    } else {
      var visibleLevels = nameValues.filter(function (nv) {
        return (
          parseFloat(nv.value) > 0 ||
          (nv.value == 0 &&
            (typeof device['LevelOffHidden'] == 'undefined' ||
              device['LevelOffHidden'] === false))
        );
      });
      // Device Config "Compact" option (block.compactSelector): compact
      // block with small buttons (themes/modern-dark .dt-selector-compact).
      // A level with an icon (block.compactIcons[level], chosen in Device
      // Config) shows only that icon; a selector with exactly three levels
      // and no icon chosen gets up/minus/down by position. Any other level
      // keeps its name as button text.
      var compact = block.compactSelector === true;
      var defaultIcons = [
        'fas fa-chevron-up',
        'fas fa-minus',
        'fas fa-chevron-down',
      ];
      block.$mountPoint.find('.mh').toggleClass('dt-selector-compact', compact);
      // Two to four levels can be shown in one of the layouts of
      // block.compactLayout: 1 = buttons with a picture of the roller shutter
      // in that position, 2 = one switch with a sliding knob, 3 = one bar and
      // the state as a pill, 4 = a roller shutter as the background.
      var layout =
        compact &&
        visibleLevels.length >= 2 &&
        visibleLevels.length <= 4 &&
        [1, 2, 3, 4].indexOf(parseInt(block.compactLayout, 10)) > -1
          ? parseInt(block.compactLayout, 10)
          : 0;
      var pictures = layout === 1;
      block.$mountPoint
        .find('.mh')
        .removeClass(SELECTOR_LAYOUT_CLASSES)
        .addClass(layout ? 'dt-sc-l' + layout : '');
      var levelPosition = visibleLevels.findIndex(function (nv) {
        return nv.value * 10 == parseFloat(device['Level']);
      });
      var livePart = selectorLivePart(
        block,
        layout,
        visibleLevels,
        levelPosition
      );
      // Without an icon of its own, a roller shutter gets a picture that
      // follows its position.
      var shutterIcon =
        layout > 1 && !coverHtml && hasShutterIcon(block, visibleLevels);
      if (shutterIcon)
        html =
          '<div class="col-xs-4 col-icon">' +
          shutterPicture(visibleLevels, Math.max(0, levelPosition)) +
          '</div>';
      html += '<div class="col-xs-8 col-data">';
      if (!hideTitle(block))
        html += '<strong class="title">' + block.title + '</strong><br />';
      html +=
        '<div class="btn-group selector-buttons' +
        (layout > 1
          ? ' dt-sc-track" style="--sc-n:' + visibleLevels.length
          : '') +
        '" data-toggle="buttons">';
      for (idx in nameValues) {
        nv = nameValues[idx];
        if (
          parseFloat(nv.value) > 0 ||
          (nv.value == 0 &&
            (typeof device['LevelOffHidden'] == 'undefined' ||
              device['LevelOffHidden'] === false))
        ) {
          var st = '';
          if (nv.value * 10 == parseFloat(device['Level'])) st = 'active';
          var checked = st ? ' checked' : '';
          var levelIcon = '';
          if (compact && !pictures) {
            levelIcon = String(
              (block.compactIcons && block.compactIcons[nv.value]) ||
                (visibleLevels.length === 3
                  ? defaultIcons[visibleLevels.indexOf(nv)] || ''
                  : '')
            );
            if (!/^[A-Za-z0-9 _-]+$/.test(levelIcon)) levelIcon = '';
          }
          html +=
            '<label class="btn btn-default ' +
            st +
            (levelIcon ? ' dt-sc-icon' : '') +
            (levelIcon && levelIcon === defaultIcons[visibleLevels.indexOf(nv)]
              ? ' dt-sc-default'
              : '') +
            '"';
          // The level name is hidden visually behind an icon; keep it
          // available as tooltip and accessible name.
          if (levelIcon) {
            var levelLabel = String(nv.name).replace(/"/g, '&quot;');
            html +=
              ' title="' + levelLabel + '" aria-label="' + levelLabel + '"';
          }
          html += '>';
          html +=
            '<input type="radio" name="options" autocomplete="off" value="' +
            nv.value * 10 +
            '"' +
            checked +
            '>';
          if (levelIcon)
            html += '<i class="' + levelIcon + '" aria-hidden="true"></i>';
          html += pictures
            ? shutterPicture(visibleLevels, visibleLevels.indexOf(nv)) +
              '<span>' +
              nv.name +
              '</span>'
            : nv.name;
          html += '</label>';
        }
      }
      html += layout === 2 ? livePart + '</div>' : '</div>' + livePart;
      html += nowPlaying;
      html += '</div>';
      block.$mountPoint
        .find('.mh')
        .off('click', '.btn-group')
        .off('change.selectorButtons', '.btn-group input[type="radio"]')
        .on(
          'change.selectorButtons',
          '.btn-group input[type="radio"]',
          function () {
            var value = $(this).val();
            if (layout > 1) {
              // Do not wait for Domoticz to show the new level.
              var $data = $(this).closest('.col-data');
              $data.find('.dt-sc-live').remove();
              var newPart = selectorLivePart(
                block,
                layout,
                visibleLevels,
                $(this).closest('.btn').index()
              );
              if (layout === 2) $data.find('.dt-sc-track').append(newPart);
              else $data.append(newPart);
              if (shutterIcon)
                $data
                  .siblings('.col-icon')
                  .html(
                    shutterPicture(
                      visibleLevels,
                      $(this).closest('.btn').index()
                    )
                  );
            }
            slideDevice(block, value);
          }
        );
    }
  }
  return html;
}

var SELECTOR_LAYOUT_CLASSES = 'dt-sc-l1 dt-sc-l2 dt-sc-l3 dt-sc-l4';

/* How far the roller shutter is closed (0 to 1) for the level at this
   position. The first level is open and the last one closed, unless the names
   say otherwise. */
function shutterClosed(levels, position) {
  var last = levels.length - 1;
  var reversed =
    /dicht|clos|gesloten|ferm|geschlossen|\bzu\b|down|neer|^(off|uit)$/i.test(
      levels[0].name
    ) || /open|ouvert|offen|\bup\b/i.test(levels[last].name);
  return (reversed ? last - position : position) / last;
}

/* No icon or image is chosen (Device Config saves its question mark for that),
   and the level names are those of a roller shutter or screen. */
function hasShutterIcon(block, levels) {
  if (block.image) return false;
  if (block.icon === '' || (block.icon && block.icon !== 'fas fa-question'))
    return false;
  return levels.some(function (level) {
    return /^(open|dicht|closed?|gesloten|ouvert|ferm\u00e9|offen|geschlossen|zu)$/i.test(
      String(level.name).trim()
    );
  });
}

/* A window with a sun screen for the level at this position: a translucent
   cloth, with the view (hills and a sun) blurred behind it. */
var shutterCount = 0;
function shutterPicture(levels, position) {
  var id = 'dt-shutter-' + ++shutterCount;
  var height = Math.round(shutterClosed(levels, position) * 54);
  var view =
    '<rect x="9" y="11" width="66" height="54" fill="url(#' +
    id +
    's)"/><circle cx="58" cy="25.6" r="10.8" fill="#fff3b0" opacity=".35"/><circle cx="58" cy="25.6" r="6.2" fill="#ffd95a"/>' +
    '<path d="M9 49.9q16.5-13 34.3-1.1t31.7-3.2V65H9z" fill="#4f9a63"/>' +
    '<path d="M9 57.4q23.1-8.6 66 1.1V65H9z" fill="#2f7a50"/>';
  var html =
    '<svg class="dt-shutter" viewBox="0 0 84 72" width="54" height="46" aria-hidden="true"><defs>' +
    '<linearGradient id="' +
    id +
    's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5aa5e6"/><stop offset="1" stop-color="#bfe6fa"/></linearGradient>' +
    '<filter id="' +
    id +
    'b" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2.6"/></filter>' +
    '<clipPath id="' +
    id +
    'c"><rect x="9" y="11" width="66" height="' +
    height +
    '"/></clipPath></defs>' +
    view +
    '<rect x="41" y="11" width="2" height="54" fill="#eef2f6"/>' +
    '<path d="M12.3 65L36.7 11H26.2L9 40.7V65z" fill="#fff" opacity=".13"/>';
  if (height) {
    html +=
      '<rect x="9" y="11" width="66" height="' +
      Math.min(54, height + 3) +
      '" opacity=".22"/><g clip-path="url(#' +
      id +
      'c)"><g filter="url(#' +
      id +
      'b)">' +
      view +
      '</g><rect class="dt-shutter-cloth" x="9" y="11" width="66" height="' +
      height +
      '" fill="#27303c" opacity=".66"/><circle cx="58" cy="25.6" r="16" fill="#ffe08a" opacity=".16"/></g>' +
      '<rect x="9" y="' +
      (8.6 + height) +
      '" width="66" height="2.4" fill="#c4ccd6"/>';
  }
  return (
    html +
    '<rect x="9" y="11" width="66" height="54" rx="2" fill="none" stroke="#eef2f6" stroke-width="2.4"/>' +
    '<rect x="5" y="4" width="74" height="8" rx="3" fill="#4a5565"/>' +
    '<rect x="6" y="66" width="72" height="3" rx="1.5" fill="#d5dce4"/></svg>'
  );
}

/* The part of the layouts 2, 3 and 4 that shows the chosen level (position -1:
   the device is at no level, so nothing is shown): the knob, the state as a
   pill, or the roller shutter with the state. The block is rendered again as
   soon as Domoticz confirms the new level; the start of the move is kept on
   the block, so a knob or shutter goes on moving instead of jumping. */
var SELECTOR_MOVE_MS = { 2: 350, 4: 1000 };
function selectorLivePart(block, layout, levels, position) {
  if (layout < 2) return '';
  var last = block.selectorMove;
  if (!last || last.position !== position) {
    last = block.selectorMove = {
      position: position,
      from: last && last.position >= 0 ? last.position : position,
      start: Date.now(),
    };
  }
  if (position < 0 || !levels[position]) return '';
  var closed = shutterClosed(levels, position);
  var state = levels[position].name;
  if (layout === 3) {
    return (
      '<span class="dt-sc-live state-pill ' +
      (closed === 0 ? 'on' : closed === 1 ? 'off' : 'mixed') +
      '">' +
      state +
      '</span>'
    );
  }
  var elapsed = Date.now() - last.start;
  var moving =
    last.from !== position &&
    !!levels[last.from] &&
    elapsed < SELECTOR_MOVE_MS[layout];
  var style = moving ? ';animation-delay:-' + elapsed + 'ms' : '';
  var move = moving ? ' dt-sc-move' : '';
  if (layout === 2) {
    return (
      '<span class="dt-sc-live dt-sc-knob' +
      move +
      '" style="--sc-i:' +
      position +
      ';--sc-from:' +
      last.from +
      style +
      '"></span>'
    );
  }
  return (
    '<span class="dt-sc-live dt-sc-roll" aria-hidden="true"><span class="' +
    move +
    '" style="--sc-i:' +
    closed +
    ';--sc-from:' +
    (moving ? shutterClosed(levels, last.from) : closed) +
    style +
    '"></span></span><span class="dt-sc-live dt-sc-state">' +
    state +
    '</span>'
  );
}
//# sourceURL=js/blocks.js
