/* global Dashticz Domoticz DT_function DT_scene _CORS_PATH settings infoMessage moment _PHP_INSTALLED language templateEngine*/

var DT_garbage = (function () {
  function garbageText(key, fallback) {
    return language.garbage && language.garbage[key]
      ? language.garbage[key]
      : fallback;
  }

  function garbageTypeName(type) {
    return language.garbage &&
      language.garbage.types &&
      language.garbage.types[type]
      ? language.garbage.types[type]
      : null;
  }

  // Wheels of the garbage truck (truckDrawing).
  var TRUCK_WHEELS = [46, 76, 170];

  return {
    name: 'garbage',
    init: function () {
      DT_function.loadCSS('./css/scene.css');
      return DT_function.loadDTScript('js/scene.js');
    },
    canHandle: function (block) {
      return (
        block &&
        (block.type === 'garbage' ||
          block.company ||
          (block.city &&
            ((block.zipcode && block.housenumber) || block.district)))
      );
    },
    defaultCfg: {
      width: settings['garbage_width'] || 12,
      hideicon:
        typeof settings['garbage_hideicon'] !== 'undefined'
          ? settings['garbage_hideicon']
          : false,
      company: settings['garbage_company'] || 'afvalinfo',
      street: settings['garbage_street'] || '',
      housenumber: settings['garbage_housenumber'] || '',
      housenumberSuffix: settings['garbage_housenumberadd'] || '',
      zipcode: settings['garbage_zipcode'] || '',
      maxitems: settings['garbage_maxitems'] || 4,
      calendar_id: settings['garbage_calendar_id'],
      icalurl: settings['garbage_icalurl'],
      refresh: 4 * 3600,
      clickHandler: true,
      containerClass: 'trash',
      garbage: settings['garbage'],
      use_cors_prefix: settings['garbage_use_cors_prefix'],
      use_colors: settings['garbage_use_colors'],
      icon_use_colors: settings['garbage_icon_use_colors'],
      use_names: settings['garbage_use_names'],
      row1_fontsize: settings['garbage_row1_fontsize'],
      row1_color: settings['garbage_row1_color'],
      row2_fontsize: settings['garbage_row2_fontsize'],
      row2_color: settings['garbage_row2_color'],
      mapping: settings['garbage_mapping'],
      date_separator: ': ',
      layout: 1,
      glayout: parseInt(settings['garbage_layout'], 10) || 1,
      switchtime: settings['garbage_switchtime'] || '16:00',
      daysahead: parseInt(settings['garbage_daysahead'], 10) || 1,
      pickuptime: settings['garbage_pickuptime'] || '12:00',
      background:
        typeof settings['garbage_background'] === 'undefined' ||
        (settings['garbage_background'] !== false &&
          String(settings['garbage_background']) !== '0'),
      bgspeed: parseFloat(settings['garbage_bgspeed']) || 100,
      // Layout 2: none, truck, street, lift or line (see sceneName).
      scene: '',
      scene_transparency: 0,
      truck_transparency: 0,
      maxdays: settings['garbage_maxdays'] || 32,
      ignoressl: false,
      defaultGarbage: 'kerstboom',
    },
    run: function (me) {
      me.order = Object.keys(me.block.garbage);
    },
    refresh: function (me) {
      me.trashToday = false;
      me.trashTomorrow = false;
      //Show 'Loading' only until the first data arrived: after a failed refresh the old data stays visible.
      if (!me.hasData) renderTemplate(me);
      loadDataForService(me).then(function () {
        var $trash = $(me.mountPoint + ' .trash');
        if (me.trashToday) $trash.addClass('trashtoday');
        else $trash.removeClass('trashtoday');
        if (me.trashTomorrow) $trash.addClass('trashtomorrow');
        else $trash.removeClass('trashtomorrow');
      });
    },
    // Exposed for the tests.
    sceneHtml: sceneHtml,
  };

  // The layout of this tile: 1 (bins side by side), 2 (card of the next
  // container) or 3 (calendar blocks next to one bin).
  function tileLayout(me) {
    return parseInt(me.block.glayout, 10) || 1;
  }

  // Layout 1 and 3 fill the whole tile. The older templates (block option
  // layout 0 and 2) keep the column with the bin.
  function fillsTile(me) {
    return tileLayout(me) === 3 || parseInt(me.block.layout, 10) === 1;
  }

  function renderTemplate(me) {
    var html = '';
    if (me.block.hideicon || tileLayout(me) === 2 || fillsTile(me)) {
      html += '<div class="col-xs-12 col-data state">';
    } else {
      html += '<div class="col-xs-4 col-icon">';
      html +=
        '<img class="trashcan" src="img/garbage/kliko.png" style="opacity:0.1" />';
      html += '</div>';
      html += '<div class="col-xs-8 col-data state">';
    }
    html += language.misc.loading;
    html += '</div>';
    $(me.mountPoint + ' .dt_state').html(html);
  }

  function getPrefixUrl(me) {
    if (me.block.use_cors_prefix) {
      return _CORS_PATH;
    }
    return '';
  }

  function getGoogleCalendarData(me, calendarId) {
    var calendarUrl =
      'https://www.googleapis.com/calendar/v3/calendars/' +
      calendarId +
      '/events';
    return $.ajax({
      url: calendarUrl,
      data: {
        key: settings['google_api_key'],
        singleEvents: true,
        timeMin: me.date.start.format('YYYY-MM-DDT00:00:00+00:00'),
        timeMax: me.date.end.format('YYYY-MM-DDT00:00:00+00:00'),
        orderBy: 'startTime',
        maxResults: getMaxItems(me),
      },
      error: function (errorData) {
        // responseJSON is missing on network, CORS and timeout errors.
        var msg =
          (errorData.responseJSON &&
            errorData.responseJSON.error &&
            errorData.responseJSON.error.message) ||
          errorData.statusText ||
          'error';
        infoMessage(
          '<font color="red">' +
            garbageText('load_error', 'Error loading garbage data') +
            '</font>',
          'Google Calendar ' + msg,
          10000
        );
      },
      success: function (data) {
        var returnDates = data.items.map(function (element) {
          var startDate;
          if (element.start.hasOwnProperty('date')) {
            startDate = moment(element.start.date);
          } else if (element.start.hasOwnProperty('dateTime')) {
            startDate = moment(element.start.dateTime);
          }
          return {
            date: startDate,
            summary: element.summary,
          };
        });
        return returnDates;
      },
    });
  }

  /* iCalendar based providers go through the calendar bridge
     (vendor/dashticz/ical/index.php, sabre/vobject), so recurring pickups
     (RRULE/RDATE/EXDATE) and moved dates are expanded the same way as in the
     calendar block. The server downloads the file, so no CORS prefix is
     needed. */
  function getIcalData(me, url) {
    // A CORS prefix in a configured URL is not needed by the bridge.
    if (_CORS_PATH && url.indexOf(_CORS_PATH) === 0)
      url = url.substring(_CORS_PATH.length);
    url = url.replace(/^https?:\/\/cors-anywhere\.herokuapp\.com\//i, '');
    var days = me.date.end.diff(moment().startOf('day'), 'days') + 2;
    return $.getJSON(settings['dashticz_php_path'] + 'ical/index.php', {
      time: new Date().getTime(),
      url: url,
      maxitems: 500,
      history: 1,
      days: Math.max(1, days),
    }).then(function (data) {
      var returnData = [];
      Object.keys(data || {}).forEach(function (key) {
        if (key === '_errors') {
          if (data[key].length > 0)
            console.warn('Warnings for garbage calendar: ', url, data[key]);
          return;
        }
        var event = data[key];
        var date = moment(event.date, 'YYYY-MM-DD');
        if (date.isBetween(me.date.start, me.date.end, null, '[]')) {
          returnData.push({
            date: date,
            summary: event.title,
          });
        }
      });
      return returnData;
    });
  }

  function getWasteApiData(me, companyCode) {
    return $.post('https://wasteapi.2go-mobile.com/api/FetchAdress', {
      companyCode: companyCode,
      postCode: me.block.zipcode,
      houseNumber: me.block.housenumber,
      houseLetter: '',
      houseNumberAddition: me.block.housenumberSuffix,
    })
      .then(function (data) {
        return $.post('https://wasteapi.2go-mobile.com/api/GetCalendar', {
          companyCode: companyCode,
          uniqueAddressID: data['dataList'][0]['UniqueId'],
          startDate: me.date.start.format('YYYY-MM-DD'),
          endDate: me.date.end.format('YYYY-MM-DD'),
          community: data['dataList'][0]['Community'],
        });
      })
      .then(function (data) {
        var dataFiltered = [];
        data.dataList.forEach(function (element) {
          element.pickupDates.forEach(function (dateElement) {
            var pickupTypes = {
              GREY: 'Restafval',
              GREEN: 'GFT',
              GREENGREY: 'GFT & Rest',
              NOTAVAILABLE1: 'Papier',
              ORANGE: 'Plastic',
              NOTAVAILABLE2: 'Kerstbomen',
              NOTAVAILABLE3: 'Restgoed',
              PACKAGES: 'Verpakkingen',
              TREE: 'Kerstbomen',
              PAPER: 'Papier',
            };
            dataFiltered.push({
              date: moment(dateElement),
              summary: pickupTypes[element._pickupTypeText],
            });
          });
        });
        return dataFiltered;
      });
  }

  function getWasteApi2Data(me, companyCode) {
    return $.post('http://wasteapi2.2go-mobile.com/api/FetchAdress', {
      companyCode: companyCode,
      postCode: me.block.zipcode,
      houseNumber: me.block.housenumber,
    })
      .then(function (data) {
        return $.post('http://wasteapi2.2go-mobile.com/api/GetCalendar', {
          companyCode: companyCode,
          uniqueAddressID: data['dataList'][0]['UniqueId'],
          startDate: me.date.start.format('YYYY-MM-DD'),
          endDate: me.date.end.format('YYYY-MM-DD'),
        });
      })
      .then(function (data) {
        var dataFiltered = [];
        data.dataList.forEach(function (element) {
          element.pickupDates.forEach(function (dateElement) {
            var pickupType =
              element.description !== 'Null'
                ? element.description
                : element._pickupTypeText;
            dataFiltered.push({
              date: moment(dateElement),
              summary: pickupType,
            });
          });
        });
        return dataFiltered;
      });
  }

  //todo: Not working anymore ...
  function getAfvalAlertData(me) {
    var baseURL = 'https://www.afvalalert.nl/kalender';
    return $.get(
      getPrefixUrl(me) +
        baseURL +
        '/' +
        encodeURIComponent(me.block.zipcode) +
        '/' +
        encodeURIComponent(me.block.housenumber) +
        encodeURIComponent(me.block.housenumberSuffix || '')
    ).then(function (data) {
      data = data.items
        .filter(function (element) {
          return moment(element.date, 'YYYY-MM-DD').isBetween(
            me.date.start,
            me.date.end,
            null,
            '[]'
          );
        })
        .map(function (element) {
          return {
            date: moment(element.date, 'YYYY-MM-DD'),
            summary: element.type,
          };
        });
      return data;
    });
  }

  /*
SENSOR_LOCATIONS_TO_URL = {
    "trashapi": [
        "http://trashapi.azurewebsites.net/trash?Location={0}&ZipCode={1}&HouseNumber={2}&HouseNumberSuffix={3}&District={4}&DiftarCode={5}&ShowWholeYear={6}"
    ]
}https://github.com/heyajohnny/afvalinfo/

*/

  function getAfvalInfoData(me, companyCode) {
    var config = {
      Location: me.block.city,
      ZipCode: me.block.zipcode,
      HouseNumber: me.block.housenumber,
      houseLetter: '',
      HouseNumberSuffix: me.block.housenumberSuffix,
      ShowWholeYear: true,
    };
    if (me.block.district) config.District = me.block.district;
    return $.get('https://trashapi.azurewebsites.net/trash', config).then(
      function (data) {
        var dataFiltered = [];
        data.forEach(function (element) {
          dataFiltered.push({
            date: moment(element.date),
            summary: element.name,
          });
        });
        return dataFiltered;
      }
    );
  }

  function getAfvalwijzerArnhemData(me) {
    var baseURL = 'http://www.afvalwijzer-arnhem.nl';
    return $.get(
      getPrefixUrl(me) +
        baseURL +
        '/applicatie?ZipCode=' +
        encodeURIComponent(me.block.zipcode) +
        '&HouseNumber=' +
        encodeURIComponent(me.block.housenumber) +
        '&HouseNumberAddition=' +
        encodeURIComponent(me.block.housenumberSuffix || '')
    ).then(function (data) {
      var returnDates = [];
      $(data)
        .find('ul.ulPickupDates li')
        .each(function (index, element) {
          returnDates.push({
            summary: $(element).find('div').remove().html().trim(),
            date: moment($(element).html().trim(), 'D-M-YYYY'),
            garbageType: mapGarbageType(me, $(element).attr('class')),
          });
        });
      return returnDates;
    });
  }

  // https://afvalkalender.purmerend.nl/adressen/1441JH:2
  //response: [{"bagid":"0439200000018093","postcode":"1441JH","huisnummer":2,"huisletter":"","toevoeging":"","description":"Kilstraat 2, 1441JH Purmerend","straat":"Kilstraat","woonplaats":"Purmerend","woonplaatsId":3103,"gemeenteId":439,"latitude":52.50251,"longitude":4.95551}]
  //then: webcal://afvalkalender.purmerend.nl/ical/0439200000018093
  //
  function getGarbageData(me, params) {
    var url =
      _CORS_PATH +
      params +
      '/adressen/' +
      encodeURIComponent(me.block.zipcode) +
      ':' +
      encodeURIComponent(me.block.housenumber) +
      ':' +
      encodeURIComponent(me.block.housenumberSuffix || '');
    return $.get(url).then(function (result) {
      var bagid = result[0].bagid;
      var ical = params + '/ical/' + bagid;
      return getIcalData(me, ical);
    });
  }

  function getGeneralData(me, params) {
    //service, address, date, random, subservice)
    var service, subservice;
    switch (typeof params) {
      case 'string':
        service = params;
        break;
      case 'object':
        service = params.service;
        subservice = params.subservice;
        break;
      default:
        console.error('parameter should be a string or object ', params);
        return;
    }
    if (!_PHP_INSTALLED) {
      console.error(
        'Domoticz error!\nGarbage requires a PHP enabled web server.'
      );
      infoMessage(
        '<font color="red">Domoticz error!',
        'Garbage requires a PHP enabled web server</font>',
        0
      );
      return;
    }
    var cURI =
      settings['dashticz_php_path'] +
      'garbage/index.php?service=' +
      service +
      (me.block.street
        ? '&street=' + encodeURIComponent(me.block.street)
        : '') +
      '&sub=' +
      subservice +
      '&zipcode=' +
      encodeURIComponent(me.block.zipcode) +
      '&nr=' +
      encodeURIComponent(me.block.housenumber) +
      '&t=' +
      encodeURIComponent(me.block.housenumberSuffix || '') +
      (me.block.ignoressl ? '&ignoressl=true' : '');
    return $.getJSON(cURI).then(function (data) {
      data = data
        .filter(function (element) {
          if (element.hasOwnProperty('dt_msg')) {
            return false;
          }
          return moment(element.date).isBetween(
            me.date.start,
            me.date.end,
            null,
            '[]'
          );
        })
        .map(function (element) {
          return {
            date: moment(element.date),
            summary: element.title,
          };
        });
      return data;
    });
  }

  //view-source:https://afval.katwijk.nl/nc/afvalkalender/afvalkalender/?tx_windwastecalendar_pi1%5Bzipcode%5D=44788729&tx_windwastecalendar_pi1%5Baction%5D=show&tx_windwastecalendar_pi1%5Bcontroller%5D=Zipcode&cHash=fb573b2d48c5fc99b66ccc07a6d8373e
  ///nc/afvalkalender/?tx_windwastecalendar_pi1%5Baction%5D=search&amp;tx_windwastecalendar_pi1%5Bcontroller%5D=Zipcode&amp;cHash=40c183c983706ba359f1122b44881a5e
  //curl -d '{"tx_windwastecalendar_pi1[action]": "search", "tx_windwastecalendar_pi1[controller]": "Zipcode", "tx_windwastecalendar_pi1[Hash]": "40c183c983706ba359f1122b44881a5e", "tx_windwastecalendar_pi1[zipcode]": "2225ZJ","tx_windwastecalendar_pi1[housenumber]": "17"}' -X POST https://afval.katwijk.nl/nc/afvalkalender/
  function getKatwijkData(me) {
    var prefix = 'https://afval.katwijk.nl/';
    /*    return $.post(getPrefixUrl() + prefix + 'nc/afvalkalender/', {
      'tx_windwastecalendar_pi1[action]': 'search',
      'tx_windwastecalendar_pi1[controller]': 'Zipcode',
      'tx_windwastecalendar_pi1[Hash]': '40c183c983706ba359f1122b44881a5e',
      'tx_windwastecalendar_pi1[zipcode]': me.block.zipcode,
      'tx_windwastecalendar_pi1[housenumber]': me.block.housenumber,
*/
    //https://www.katwijk.nl/wonen-en-verbouwen/afval-inzamelen/afval-kalender?tx_opengemeentenwastemanagement%5Bhousenumber%5D=25&tx_opengemeentenwastemanagement%5Bpostalcode%5D=2225ZJ&type=1650453874&cHash=f486b5188550e7c9c11e7fecd3f1de59
    var postfix =
      'tx_windwastecalendar_pi1[action]=search&tx_windwastecalendar_pi1[controller]=Zipcode&tx_windwastecalendar_pi1[Hash]=6e6e80066d09747e8df35d5ff2d1e27b' +
      '&tx_windwastecalendar_pi1[zipcode]=' +
      me.block.zipcode +
      '&tx_windwastecalendar_pi1[housenumber]=' +
      me.block.housenumber;
    return $.post(
      getPrefixUrl(me) + prefix + 'nc/afvalkalender/?' + postfix
    ).then(function (data) {
      var elementHref = $(data).find('.ical .link a').attr('href');
      return getIcalData(me, prefix + elementHref);
    });
  }

  function getRd4Data(me) {
    return $.get(
      getPrefixUrl(me) +
        'https://www.rd4info.nl/NSI/Burger/Aspx/afvalkalender_general_text.aspx?pc=' +
        me.block.zipcode +
        '&nr=' +
        me.block.housenumber +
        '&t=' +
        me.block.housenumberSuffix
    ).then(function (data) {
      var returnDates = [];
      var previous;
      do {
        previous = data;
        data = data.replace(/<script\b[\s\S]*?<\/script[^>]*>/gi, '');
      } while (data !== previous);
      data = data
        .replace(/<img .*?>/g, '')
        .replace(/<head>(?:.|\n|\r)+?<\/head>/g, '')
        .replace(/<table class="contentTable" (?:.|\n|\r)+?<\/table>/g, '')
        .replace(/<input (?:.|\n|\r)+?\/>/g, '')
        .replace(/<div id="Afvalkalender1_pnlSearch"(?:.|\n|\r)+?<\/div>/g, '')
        .replace(/<a (?:.|\n|\r)+?<\/a>/g, '');
      $(data)
        .find('#Afvalkalender1_pnlAfvalKalender table.plaintextMonth tr')
        .each(function (index, element) {
          if (element.innerText.length) {
            returnDates.push({
              date: moment(
                $(element).find('td')[0].innerText.trim(),
                'dddd DD MMMM YYYY',
                'nl'
              ),
              summary: $(element).find('td')[1].innerText,
            });
          }
        });
      returnDates = returnDates.filter(function (element) {
        return element.date.isBetween(me.date.start, me.date.end, null, '[]');
      });
      return returnDates;
    });
  }

  ///http://dashticz.nl/afval/?service=afvalstromen&sub=alphenaandenrijn&zipcode=2401AR&nr=261&t=

  //http://dashticz.nl/afval/?service=deafvalapp&zipcode=5692VG&nr=33&t=

  //http://dashticz.nl/afval/?service=mijnafvalwijzer&zipcode=3825AL&nr=41&t=
  function getMijnAfvalwijzerData(me, param) {
    //  getGeneralData('mijnafvalwijzer', address, date, random);
    function getDate(data, startidx) {
      var collDateSplit = data[startidx].split(' ');
      var year =
        collDateSplit.length > 3 ? collDateSplit[3] : new Date().getFullYear();
      var dateStr =
        '' + Number(collDateSplit[1]) + ' ' + collDateSplit[2] + ' ' + year;
      return moment(dateStr, 'D MMM YYYY', 'nl');
    }

    var url =
      getPrefixUrl(me) +
      (param || 'https://www.mijnafvalwijzer.nl') +
      '/nl/' +
      me.block.zipcode +
      '/' +
      me.block.housenumber +
      '/';
    return $.get(url).then(function (result) {
      var returnDates = [];
      var newHTMLDocument =
        document.implementation.createHTMLDocument('scrape');
      newHTMLDocument.documentElement.innerHTML = result;
      var first_elt = newHTMLDocument.firstElementChild;
      var res = first_elt.getElementsByClassName('wasteInfoIcon');
      var res_length = res.length;
      for (var idx = 0; idx < res_length; idx++) {
        var el = res[idx];
        var p = el.getElementsByTagName('p');
        var l = p.length;
        for (var i = 0; i < l; i++) {
          el = p[i];
          var data = el.innerText.split('\n');
          var startidx = data[0] ? 0 : 1;
          var collDate = getDate(data, startidx);
          if (!collDate.isValid()) {
            startidx += 1;
            collDate = getDate(data, startidx);
          }
          var summary = data[startidx + 1].trim();
          if (data.length > startidx + 2) summary += data[startidx + 2].trim();
          returnDates.push({
            date: collDate,
            summary: summary,
          });
        }
      }
      return returnDates;
    });
  }

  function getRovaData(me) {
    //https://www.rova.nl/api/waste-calendar/upcoming?postalcode=3829BL&houseNumber=17&addition=&take=20
    //index.php still contains the previous version of Rova
    var url =
      getPrefixUrl(me) +
      'https://www.rova.nl/api/waste-calendar/upcoming?postalcode=' +
      me.block.zipcode +
      '&houseNumber=' +
      me.block.housenumber +
      '&addition=' +
      me.block.housenumberSuffix +
      '&take=' +
      me.block.maxitems;

    return $.getJSON(url).then(function (data) {
      return data.map(function (el) {
        return {
          date: moment(el.date),
          summary: el.garbageType,
        };
      });
    });
  }

  function filterReturnDates(me, returnDates) {
    return returnDates
      .map(function (element) {
        return {
          date: element.date,
          summary: element.summary,
          garbageType:
            element.garbageType || mapGarbageType(me, element.summary),
        };
      })
      .sort(function (a, b) {
        var res = a.date > b.date ? 1 : b.date > a.date ? -1 : 0;
        if (res) return res;
        if (!me.order) return 0;
        var sort_a = me.order.indexOf(a.garbageType);
        var sort_b = me.order.indexOf(b.garbageType);
        if (sort_a === sort_b) return 0;
        if (sort_a === -1) return 1;
        if (sort_b === -1) return -1;
        return sort_a > sort_b ? 1 : -1;
      })
      .filter(function (element) {
        return (
          me.block.garbage.hasOwnProperty(element.garbageType) &&
          element.date.isBetween(me.date.start, me.date.end, null, '[]')
        );
      })
      .slice(0, getMaxItems(me));
  }

  function mapReturnDates(me, garbage, isFirstRow) {
    var name = me.block.garbage[garbage.garbageType].name;
    var localizedName = garbageTypeName(garbage.garbageType);
    // Garbage dates follow the selected Dashticz locale, just like their labels.
    var localizedDate = garbage.date.locale(settings['language']);

    var styles = [];
    if (me.block.use_colors) {
      styles.push('color:' + me.block.garbage[garbage.garbageType].code);
    }
    // Row 1 (the topmost, soonest pickup) and the rows after it can each get
    // their own font size/color, independent of the per-garbage-type color.
    var rowFontSize = isFirstRow
      ? me.block.row1_fontsize
      : me.block.row2_fontsize;
    var rowColor = isFirstRow ? me.block.row1_color : me.block.row2_color;
    if (rowFontSize) styles.push('font-size:' + parseFloat(rowFontSize) + 'px');
    if (rowColor) styles.push('color:' + rowColor);

    var result = {
      rowClass: 'trashrow',
      trashDate: localizedDate.format('l'),
      trashType: me.block.use_names
        ? name
        : localizedName ||
          (garbage.summary
            ? garbage.summary.charAt(0).toUpperCase() + garbage.summary.slice(1)
            : name),
      color: styles.length ? ' style="' + styles.join(';') + '"' : '',
      // Layout 1: each pickup has its own 3D bin and type name in the waste
      // type color, like layout 2. The row color applies to the day.
      binUri: me.block.hideicon
        ? ''
        : klikoUri(
            parseHex(me.block.garbage[garbage.garbageType].code),
            garbage.garbageType
          ),
      accent:
        'rgb(' +
        visibleColor(me.block.garbage[garbage.garbageType].code).join(',') +
        ')',
      dateColor: rowColor || '',
      // Calendar block of layout 3.
      dayNum: localizedDate.format('D'),
      monthShort: localizedDate.format('MMM').replace('.', ''),
    };
    if (garbage.date.isSame(moment(), 'day')) {
      result.trashDate = language.weekdays.today;
      result.rowClass = 'trashtoday';
      me.trashToday = true;
    } else if (garbage.date.isSame(moment().add(1, 'days'), 'day')) {
      result.trashDate = language.weekdays.tomorrow;
      result.rowClass = 'trashtomorrow';
      me.trashTomorrow = true;
    } else if (garbage.date.isBefore(moment().add(1, 'week'))) {
      result.trashDate = localizedDate.format('dddd');
    }

    return result;
  }

  // ---- Layout 2: one card for the next container ----
  // The card shows the container of tomorrow from the switch time (default
  // 16:00) the day before, until the same time on the collection day. After
  // that time the bin has been emptied and the card stays empty until the
  // next window opens.

  function parseSwitchTime(value) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(value || '').trim());
    if (m && +m[1] < 24 && +m[2] < 60) return { h: +m[1], m: +m[2] };
    return { h: 16, m: 0 };
  }

  // Unique ids for the SVG gradients, so tiles on one page never share them.
  function nextSvgId() {
    nextSvgId.n = (nextSvgId.n || 0) + 1;
    return nextSvgId.n;
  }

  function esc(text) {
    return $('<div>').text(text).html();
  }

  function parseHex(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return [67, 160, 71];
    var n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // Mix a color with white (amount > 0) or black (amount < 0).
  function mix(rgb, amount) {
    var target = amount < 0 ? 0 : 255;
    var f = Math.abs(amount);
    return rgb.map(function (v) {
      return Math.round(v + (target - v) * f);
    });
  }

  function shade(rgb, amount) {
    return 'rgb(' + mix(rgb, amount).join(',') + ')';
  }

  // Dark waste colors (black, dark green) would disappear on the dark tile,
  // so they are lifted to a vivid minimum lightness, keeping their hue.
  function visibleColor(hex) {
    var c = parseHex(hex).map(function (v) {
      return v / 255;
    });
    var max = Math.max(c[0], c[1], c[2]);
    var min = Math.min(c[0], c[1], c[2]);
    var l = (max + min) / 2;
    var d = max - min;
    var sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    var h = 0;
    if (d) {
      if (max === c[0]) h = ((c[1] - c[2]) / d + 6) % 6;
      else if (max === c[1]) h = (c[2] - c[0]) / d + 2;
      else h = (c[0] - c[1]) / d + 4;
    }
    if (sat > 0.15) sat = Math.max(sat, 0.6);
    l = Math.max(l, sat > 0.15 ? 0.42 : 0.5);
    var k = function (n) {
      var q = (n + h * 2) % 12;
      return Math.round(
        255 *
          (l -
            sat * Math.min(l, 1 - l) * Math.max(-1, Math.min(q - 3, 9 - q, 1)))
      );
    };
    return [k(0), k(8), k(4)];
  }

  function symbolSvg(type) {
    if (/^(gft|kerstboom)$/.test(type)) {
      return (
        '<path d="M32 38c-9 3-13 11-11 20 9 1 17-3 19-12 1-3 1-6 0-8-3 0-6 0-8 0z" fill="#fff" opacity=".95"/>' +
        '<path d="M24 57c4-6 8-10 13-13" stroke="rgba(0,0,0,.25)" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
      );
    }
    var arm =
      '<path d="M32 40a9 9 0 0 1 8 5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M42 41l1 8l-8-2z" fill="#fff"/>';
    return (
      '<g opacity=".95">' +
      arm +
      '<g transform="rotate(120 32 50)">' +
      arm +
      '</g><g transform="rotate(240 32 50)">' +
      arm +
      '</g></g>'
    );
  }

  // Draws a 3D looking bin in the color of the waste type. state: tomorrow,
  // today (at the curb), emptied (lid open).
  function klikoSvg(rgb, type, state, id) {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" class="trashcard-kliko ' +
      state +
      '" viewBox="' +
      (state === 'emptied' ? '-4 -8 76 98' : '2 4 60 86') +
      '" aria-hidden="true">' +
      klikoDrawing(rgb, type, state, id) +
      '</svg>'
    );
  }

  function klikoDrawing(rgb, type, state, id) {
    var base = shade(rgb, 0);
    var light = shade(rgb, 0.3);
    var dark = shade(rgb, -0.38);
    var lidLight = shade(rgb, 0.18);
    var lid = state === 'emptied' ? '<g transform="rotate(-32 8 17)">' : '<g>';
    return (
      '<defs><linearGradient id="kb' +
      id +
      '" x1="0" x2="1"><stop offset="0" stop-color="' +
      light +
      '"/><stop offset=".5" stop-color="' +
      base +
      '"/><stop offset="1" stop-color="' +
      dark +
      '"/></linearGradient><linearGradient id="kl' +
      id +
      '" x1="0" x2="1"><stop offset="0" stop-color="' +
      lidLight +
      '"/><stop offset="1" stop-color="' +
      shade(rgb, -0.2) +
      '"/></linearGradient></defs>' +
      '<ellipse cx="32" cy="83" rx="22" ry="4" fill="#000" opacity=".5"/>' +
      '<path d="M11 21h42l-4 55a5 5 0 0 1-5 5H20a5 5 0 0 1-5-5z" fill="url(#kb' +
      id +
      ')"/>' +
      '<path d="M14 24h4l3 52h-3z" fill="#fff" opacity=".14"/>' +
      symbolSvg(type) +
      lid +
      '<rect x="5" y="8" width="54" height="14" rx="5" fill="url(#kl' +
      id +
      ')"/>' +
      '<rect x="8" y="10" width="48" height="3" rx="1.5" fill="#fff" opacity=".28"/>' +
      '<rect x="22" y="16" width="20" height="4" rx="2" fill="#000" opacity=".25"/>' +
      '</g>' +
      '<circle cx="19" cy="82" r="5" fill="#1a1a1a"/><circle cx="45" cy="82" r="5" fill="#1a1a1a"/>' +
      '<circle cx="19" cy="82" r="1.8" fill="#666"/><circle cx="45" cy="82" r="1.8" fill="#666"/>'
    );
  }

  // Arrow in a circle with a soft ring that pulses: the bin goes out to the curb.
  function arrowSvg() {
    return '<svg class="trashcard-check trashcard-arrow" viewBox="0 0 40 28" aria-hidden="true"><circle class="trashcard-ring" cx="20" cy="14" r="11" fill="none" stroke="currentColor" stroke-width="3"/><circle class="trashcard-ring trashcard-ring2" cx="20" cy="14" r="11" fill="none" stroke="currentColor" stroke-width="3"/><circle class="trashcard-dot" cx="20" cy="14" r="11" fill="currentColor"/><path d="M13 14h13M21 9l5 5l-5 5" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
  }

  function checkSvg() {
    return '<svg class="trashcard-check" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M6.5 12.5l3.8 3.8l7.2-8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  // Background: a line-art garbage truck that slowly drives by, behind the
  // bin and the text. Speed is a percentage (100 = one pass in 24 seconds).
  function truckBackground(me) {
    if (sceneName(me) !== 'truck') return '';
    var speed = Math.min(
      Math.max(parseFloat(me.block.bgspeed) || 100, 20),
      300
    );
    var secs = Math.round((24 * 100) / speed);
    return (
      '<span class="trashcard-bg" aria-hidden="true"><span class="trashcard-road"></span>' +
      '<svg class="trashcard-truck" style="animation-duration:' +
      secs +
      's" viewBox="-80 -60 160 70" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round">' +
      '<path d="M-70 -50h86v44h-86zM16 -40h28l14 18v16H16z"/><rect x="24" y="-34" width="18" height="12"/>' +
      '<circle cx="-42" cy="-4" r="10"/><circle cx="40" cy="-4" r="10"/></svg></span>'
    );
  }

  // ---- Layout 2: scene with a garbage truck and the bins (option scene) ----

  // Without an own choice the older switch (background) decides: the drawing
  // of a passing truck, or nothing.
  function sceneName(me) {
    var name = String(me.block.scene || '');
    if (/^(none|truck|street|lift|line)$/.test(name)) return name;
    return me.block.background ? 'truck' : 'none';
  }

  function hasScene(me) {
    return /^(street|lift|line)$/.test(sceneName(me));
  }

  function recycleSign(color) {
    return (
      '<g transform="translate(88 38)" fill="none" stroke="' +
      color +
      '" stroke-opacity=".8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
      [0, 120, 240]
        .map(function (angle) {
          return (
            '<path transform="rotate(' +
            angle +
            ')" d="M-5-9.5A11 11 0 0 1 8-7M8.5-12.5 8.4-6.7 2.7-6.8"/>'
          );
        })
        .join('') +
      '</g>'
    );
  }

  // The garbage truck on 200 x 90 units, the loader at the left.
  function truckDrawing(id, day) {
    var wheels = TRUCK_WHEELS.map(function (x) {
      return (
        '<circle cx="' +
        x +
        '" cy="76" r="13" fill="#07080b"/><circle cx="' +
        x +
        '" cy="76" r="11" fill="#15171c" stroke="#3a3f48"/>' +
        '<g class="dt-scene-wheel"><circle cx="' +
        x +
        '" cy="76" r="6.5" fill="#7d8590"/>' +
        [0, 72, 144, 216, 288]
          .map(function (angle) {
            return (
              '<path d="M' +
              x +
              ' 76v-5.5" stroke="#23272e" stroke-width="2.4" transform="rotate(' +
              angle +
              ' ' +
              x +
              ' 76)"/>'
            );
          })
          .join('') +
        '</g>'
      );
    }).join('');
    return (
      '<defs>' +
      DT_scene.gradient(id + 'b', [
        [0, '#e2a12a'],
        [0.45, '#a8700f'],
        [1, '#4a3005'],
      ]) +
      DT_scene.gradient(
        id + 'g',
        [
          [0, '#5c7590'],
          [0.5, '#1b2836'],
          [1, '#0c131b'],
        ],
        'x2="1" y2="1"'
      ) +
      DT_scene.gradient(
        id + 'l',
        [
          [0, '#ffe9b0', 0.6],
          [1, '#ffe9b0', 0],
        ],
        'x2="1" y2="0"'
      ) +
      '</defs>' +
      (day
        ? ''
        : '<path class="dt-scene-beam" d="M193 56 262 42V94L193 66z" fill="url(#' +
          id +
          'l)"/>') +
      '<g class="dt-scene-bob">' +
      '<path d="M10 68V30L30 9H146V68zM150 70V20q0-4 4-4h20q8 0 10 7l7 21q3 3 3 8v18z" fill="url(#' +
      id +
      'b)"/>' +
      '<path d="M12 31 30 11H145" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.3"/>' +
      '<path d="M10 32 27 15V60H10z" fill="#0b0c10" opacity=".8"/>' +
      '<path d="M50 10V67M126 10V67M155 48v20" stroke="#000" stroke-opacity=".35" stroke-width="1.5"/>' +
      '<path d="M30 58H146" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>' +
      recycleSign('#fff') +
      '<path d="M158 22h13q6 0 8 6l5 16h-26z" fill="url(#' +
      id +
      'g)"/><path d="M162 23h6l7 20h-7z" fill="#fff" opacity=".13"/>' +
      '<path d="M6 66H194v7q0 3-3 3H8q-3 0-3-3z" fill="#14161b"/>' +
      '<path d="M186 52q7 1 8 9h-8z" fill="#fff4cf"/><path d="M7 60h5v8H7z" fill="#ff3b30"/>' +
      '<g class="trash-beacon"><circle cx="164" cy="13" r="12" fill="#ff9d1e" opacity=".18"/>' +
      '<path d="M159 16v-3q0-4 5-4t5 4v3z" fill="#ff9d1e"/></g>' +
      wheels +
      '</g>'
    );
  }

  function truckLines() {
    return (
      '<g class="dt-scene-bob" fill="none" stroke="#ffb300" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">' +
      '<path stroke-opacity=".6" d="M10 66V30L30 9H146V66M27 15V60H10M50 10V66M126 10V66M150 66V20q0-4 4-4h20q8 0 10 7l7 21q3 3 3 8v14M158 22h13q6 0 8 6l5 16h-26zM6 66H37M55 66h12M85 66h76M179 66h15M186 52q7 1 8 9h-8z"/>' +
      recycleSign('#ffb300') +
      '<path class="dt-scene-run" pathLength="100" stroke="#ffe0a0" stroke-width="2.4" d="M10 66V30L30 9H146V16H174q8 0 10 7l7 21q3 3 3 8v14"/>' +
      '<path class="trash-beacon" d="M159 14v-2q0-4 5-4t5 4v2z" fill="#ff9d1e"/>' +
      TRUCK_WHEELS.map(function (x) {
        return (
          '<circle cx="' +
          x +
          '" cy="76" r="12"/><g class="dt-scene-wheel"><circle cx="' +
          x +
          '" cy="76" r="6"/><path d="M' +
          (x - 6) +
          ' 76h12M' +
          x +
          ' 70v12"/></g>'
        );
      }).join('') +
      '</g>'
    );
  }

  function binLines(rgb, state) {
    return (
      '<g fill="none" stroke="rgb(' +
      rgb.join(',') +
      ')" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">' +
      '<path d="M11 22h42l-4 54a5 5 0 0 1-5 5H20a5 5 0 0 1-5-5z"/>' +
      '<rect x="5" y="8" width="54" height="14" rx="5"' +
      (state === 'emptied' ? ' transform="rotate(-32 8 17)"' : '') +
      '/><circle cx="19" cy="83" r="4"/><circle cx="45" cy="83" r="4"/>' +
      '<path d="M24 34v34M32 34v34M40 34v34" stroke-opacity=".45"/></g>'
    );
  }

  function streetLamp(x, day) {
    if (day) {
      return (
        '<path d="M' +
        x +
        ' 95V41q0-5 6-5" stroke="#8f98a3" stroke-width="2" fill="none"/><path d="M' +
        (x + 3) +
        ' 35h9l-1.5 3.5h-6z" fill="#b4bcc6"/>'
      );
    }
    return (
      '<path d="M' +
      (x + 7) +
      ' 37l-22 58h48z" fill="#ffcf70" opacity=".09"/><path d="M' +
      x +
      ' 95V41q0-5 6-5" stroke="#4a5361" stroke-width="2" fill="none"/>' +
      '<circle cx="' +
      (x + 7) +
      '" cy="37" r="9" fill="#ffcf70" opacity=".12"/><circle cx="' +
      (x + 7) +
      '" cy="37" r="5" fill="#ffcf70" opacity=".22"/><circle cx="' +
      (x + 7) +
      '" cy="37" r="2.2" fill="#ffe2a0"/>'
    );
  }

  // bins: [{rgb, type}], the first one stands nearest to the truck. The day
  // before and after the collection the bins stand under a street lamp, on
  // the day itself the truck is there.
  function sceneHtml(name, state, bins, options, id, day) {
    var today = state === 'today';
    var width = 230;
    // Without the truck there is room for large bins. On the day itself they
    // stay in proportion to the truck.
    var scale = !today ? 0.7 : name === 'street' ? 0.42 : 0.5;
    var top = !today ? 34.6 : name === 'street' ? 49 : 52;
    var right = !today ? 100 : name === 'street' ? 82 : 64;
    var subject = bins
      .slice(0, 3)
      .map(function (bin, index) {
        var drawing =
          name === 'line'
            ? binLines(bin.rgb, state)
            : klikoDrawing(bin.rgb, bin.type, state, id + index);
        var cls = !today
          ? ''
          : name === 'street'
            ? 'dt-scene-bob'
            : name === 'lift' && index === 0
              ? 'trash-lift'
              : '';
        return (
          '<g transform="translate(' +
          (right - index * scale * 66) +
          ' ' +
          top +
          ') scale(' +
          scale +
          ')"><g class="' +
          cls +
          '">' +
          drawing +
          '</g></g>'
        );
      })
      .join('');
    if (today) {
      // The bin that is being emptied tips into the truck from behind.
      subject =
        '<g transform="translate(102 46) scale(.55)">' +
        (name === 'line' ? truckLines() : truckDrawing(id, day)) +
        '</g>' +
        subject;
    } else {
      subject = streetLamp(150, day) + subject;
    }
    return DT_scene.html({
      cls:
        'trash-scene trash-scene-' +
        name +
        (today && name !== 'lift' ? '' : ' trash-scene-still') +
        (day ? ' trash-scene-day' : ''),
      surroundings:
        name === 'line'
          ? ''
          : day
            ? DT_scene.dayStreet(29)
            : DT_scene.street(29),
      sky: name === 'line' || day ? '' : DT_scene.stars(),
      top: 29,
      subject: subject,
      width: width,
      sceneTransparency: options.scene_transparency,
      subjectTransparency: options.truck_transparency,
      speed: options.bgspeed,
    });
  }

  function showScene(me, html) {
    DT_scene.show($(me.mountPoint + ' .trash').first(), html);
  }

  function daysAheadMax(me) {
    return Math.min(Math.max(parseInt(me.block.daysahead, 10) || 1, 1), 14);
  }

  // The bin as an image, so the Bin scale setting keeps working in layout 1.
  function klikoUri(rgb, type) {
    return (
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(klikoSvg(rgb, type, 'tomorrow', 0))
    );
  }

  function atTime(day, t) {
    return day.clone().hour(t.h).minute(t.m).second(0);
  }

  // Whether the sun is up, and when that changes. Domoticz sends the times of
  // today as HH:MM. Until they are there it is night.
  function sunState(now) {
    var devices = Domoticz.getAllDevices() || {};
    var times = [devices['_Sunrise'], devices['_Sunset']].map(function (time) {
      var match = /^(\d{1,2}):(\d{2})/.exec(time || '');
      return match && atTime(now, { h: +match[1], m: +match[2] });
    });
    var rise = times[0];
    var set = times[1];
    if (!rise || !set) {
      return { day: false, next: now.clone().add(1, 'minute') };
    }
    var day = !now.isBefore(rise) && now.isBefore(set);
    return {
      day: day,
      next: day ? set : now.isBefore(rise) ? rise : rise.add(1, 'day'),
    };
  }

  function renderCard(me) {
    var dates = me.cardDates || [];
    var now = moment();
    var sw = parseSwitchTime(me.block.switchtime);
    var pu = parseSwitchTime(me.block.pickuptime || '12:00');
    var $divState = me.$mountPoint.find('.state');
    var $trash = $(me.mountPoint + ' .trash').addClass('trash-card');
    var focus = null;

    me.trashToday = false;
    me.trashTomorrow = false;
    if (me.cardTimer) clearTimeout(me.cardTimer);
    function again(at) {
      var wait = Math.min(Math.max(at.diff(moment()) + 1000, 1000), 2147000000);
      me.cardTimer = setTimeout(function () {
        renderCard(me);
      }, wait);
    }

    for (var i = 0; i < dates.length; i++) {
      if (atTime(dates[i].date, sw).isAfter(now)) {
        focus = dates[i];
        break;
      }
    }
    if (!focus) {
      showScene(me, '');
      $divState.text(garbageText('no_data', 'No collection data found'));
      return;
    }
    var end = atTime(focus.date, sw);
    var start = end.clone().subtract(daysAheadMax(me), 'days');
    if (start.isAfter(now)) {
      // Outside the window the card stays empty until the window opens.
      showScene(me, '');
      $divState.empty();
      $trash.removeClass('trashtoday trashtomorrow');
      again(start);
      return;
    }

    var daysAhead = focus.date
      .clone()
      .startOf('day')
      .diff(now.clone().startOf('day'), 'days');
    var pickup = atTime(focus.date, pu);
    var state =
      daysAhead > 0 ? 'tomorrow' : pickup.isAfter(now) ? 'today' : 'emptied';
    var sun = sunState(now);
    var next = state === 'today' ? pickup : end;
    again(sun.next.isBefore(next) ? sun.next : next);

    // Several containers on the same day are shown together, one line each.
    var sameDay = dates.filter(function (d) {
      return d.date.isSame(focus.date, 'day');
    });
    var rows = sameDay.map(function (el) {
      var item = mapReturnDates(me, el, true);
      var binRgb = parseHex(me.block.garbage[el.garbageType].code);
      var rgb = visibleColor(me.block.garbage[el.garbageType].code);
      var accent = 'rgb(' + rgb.join(',') + ')';
      var label =
        state === 'emptied'
          ? garbageText('emptied', 'Emptied')
          : daysAhead === 0
            ? language.weekdays.today
            : daysAhead === 1
              ? language.weekdays.tomorrow
              : focus.date.clone().locale(settings['language']).format('dddd');
      var second =
        state === 'emptied'
          ? checkSvg()
          : state === 'tomorrow'
            ? arrowSvg()
            : '';
      return (
        '<div class="trashcard-row ' +
        state +
        '" style="--trash-color:' +
        accent +
        '">' +
        // The scene has its own bins.
        (hasScene(me)
          ? ''
          : klikoSvg(binRgb, el.garbageType, state, nextSvgId())) +
        '<span class="trashcard-text"><span class="trashcard-line"><span class="trashcard-when">' +
        esc(label) +
        '</span><span class="trashsep">' +
        (me.block.date_separator || ': ') +
        '</span><span class="trashtype">' +
        esc(item.trashType) +
        '</span></span>' +
        (second
          ? '<span class="trashcard-second ' +
            'trashcard-right' +
            '">' +
            second +
            '</span>'
          : '') +
        '</span></div>'
      );
    });
    if (!me.sceneId) me.sceneId = DT_scene.newId();
    showScene(
      me,
      hasScene(me)
        ? sceneHtml(
            sceneName(me),
            state,
            sameDay.map(function (el) {
              return {
                rgb: visibleColor(me.block.garbage[el.garbageType].code),
                type: el.garbageType,
              };
            }),
            me.block,
            me.sceneId,
            sun.day
          )
        : ''
    );
    me.trashToday = state !== 'tomorrow' && daysAhead === 0;
    me.trashTomorrow = daysAhead > 0;
    $divState.html(
      '<div class="trashcard">' + truckBackground(me) + rows.join('') + '</div>'
    );
    $trash
      .toggleClass('trashtoday', me.trashToday)
      .toggleClass('trashtomorrow', me.trashTomorrow);
  }

  function addToContainer(me, returnDates) {
    var $div = me.$mountPoint;
    var $divState = $div.find('.state');
    returnDates = filterReturnDates(me, returnDates);
    if (!returnDates.length) {
      if (tileLayout(me) === 2) showScene(me, '');
      $divState.text(garbageText('no_data', 'No collection data found'));
      return;
    }

    if (tileLayout(me) === 2) {
      me.cardDates = returnDates;
      return renderCard(me);
    }

    $(me.mountPoint + ' .trash').toggleClass('trash-fill', fillsTile(me));

    // The other templates (block option layout 0 and 2) keep one bin next to
    // the text, in the color of the first pickup (grey when Use icon colors
    // is off).
    var firstType = returnDates[0].garbageType;
    $div
      .find('.col-icon img.trashcan')
      .attr(
        'src',
        klikoUri(
          parseHex(
            me.block.icon_use_colors
              ? me.block.garbage[firstType].code
              : '#8a8f98'
          ),
          firstType
        )
      )
      .css('opacity', '1');

    var templateName =
      'garbage_' + (tileLayout(me) === 3 ? 3 : me.block.layout);

    return templateEngine.load(templateName).then(function (template) {
      var data = {
        trashSep: me.block.date_separator,
        rowCount: returnDates.length,
      };

      data.items = returnDates.map(function (el, index) {
        return mapReturnDates(me, el, index === 0);
      });
      data.binUri = data.items[0].binUri;

      $divState.html(template(data));
    });
  }

  function mapGarbageType(me, garbageType) {
    var mappedType = me.block.defaultGarbage;
    if (garbageType) {
      $.each(me.block.mapping, function (index, element) {
        $.each(element, function (index2, element2) {
          var regex = new RegExp(element2, 'i');
          if (garbageType.match(regex)) {
            mappedType = index;
          }
        });
      });
    }
    return mappedType;
  }

  function getMaxItems(me) {
    return me.block.maxitems;
  }

  function loadDataForService(me) {
    me.date = {
      start: moment().startOf('day'),
      end: moment()
        .add(me.block.maxdays - 1, 'days')
        .endOf('day'),
    };

    var zipcode = me.block.zipcode;
    var housenumber = me.block.housenumber;

    var serviceProperties = {
      googlecalendar: {
        handler: getGoogleCalendarData,
        param: me.block.calendar_id,
      },
      ical: {
        handler: getIcalData,
        param: me.block.icalurl,
      },
      reinis: {
        //Reinis moved to a new platform; the old Opzet API no longer exists.
        //Use the public iCal subscription link from reinis.nl/kalender
        //(Toevoegen aan agenda > Link kopiëren) as garbage_icalurl. The
        //server-side calendar bridge fetches it, so CORS is not an issue.
        handler: getIcalData,
        param: me.block.icalurl,
      },
      afvalalert: {
        handler: getAfvalAlertData,
      },
      afvalinfo: {
        handler: getAfvalInfoData,
      },
      afvalstoffendienst: {
        handler: getMijnAfvalwijzerData,
        param: 'https://afvalstoffendienstkalender.nl',
      },
      afvalwijzerarnhem: {
        handler: getAfvalwijzerArnhemData,
      },
      almere: {
        handler: getWasteApi2Data,
        param: '53d8db94-7945-42fd-9742-9bbc71dbe4c1',
      },
      alphenaandenrijn: {
        handler: getGeneralData,
        param: {
          service: 'afvalstromen',
          subservice: 'alphenaandenrijn',
        },
      },
      area: {
        handler: getWasteApiData,
        param: 'adc418da-d19b-11e5-ab30-625662870761',
      },
      avalex: {
        handler: getGeneralData,
        param: {
          service: 'ximmio',
          subservice: 'avalex',
        },
      },
      avri: {
        handler: getGeneralData,
        param: {
          service: 'ximmio',
          subservice: 'avri',
        },
      },
      barafvalbeheer: {
        handler: getWasteApiData,
        param: 'bb58e633-de14-4b2a-9941-5bc419f1c4b0',
      },
      best: {
        handler: getMijnAfvalwijzerData,
      },
      circulusberkel: {
        handler: getGeneralData,
        param: {
          service: 'circulusberkel',
          //          subservice: 'circulusberkel',
        },
      },
      cure: {
        handler: getMijnAfvalwijzerData,
      },
      cyclusnv: {
        handler: getGeneralData,
        param: {
          service: 'afvalstromen',
          subservice: 'cyclusnv',
        },
      },
      dar: {
        handler: getGeneralData,
        param: {
          service: 'afvalstromen',
          subservice: 'dar',
        },
      },
      deafvalapp: {
        handler: getGeneralData,
        param: {
          service: 'deafvalapp',
        },
      },
      edg: {
        handler: getGeneralData,
        param: 'edg',
      },
      gad: {
        handler: getGarbageData,
        param: 'https://inzamelkalender.gad.nl',
      },
      gemeenteberkelland: {
        handler: getGeneralData,
        param: {
          service: 'afvalstromen',
          subservice: 'gemeenteberkelland',
        },
      },
      goes: {
        //https://afvalkalender.goes.nl/2020/4464AS-43.ics
        handler: getIcalData,
        param:
          'https://afvalkalender.goes.nl/' +
          moment().format('YYYY') +
          '/' +
          zipcode +
          '-' +
          housenumber +
          '.ics',
      },
      groningen: {
        handler: getMijnAfvalwijzerData,
      },
      hvc: {
        handler: getGeneralData,
        param: {
          service: 'afvalstromen',
          subservice: 'hvc',
        },
      },
      katwijk: {
        handler: getKatwijkData,
      },
      maashorst: {
        handler: getGeneralData,
        param: {
          service: 'deafvalapp',
        },
      },
      meerlanden: {
        handler: getGeneralData,
        param: {
          service: 'ximmio',
          subservice: 'meerlanden',
        },
      },
      mijnafvalwijzer: {
        handler: getMijnAfvalwijzerData,
      },
      blink: {
        handler: getGarbageData,
        param: 'https://mijnblink.nl',
      },
      omrin: {
        handler: getGeneralData,
        param: 'omrin',
      },
      ophaalkalender: {
        handler: getGeneralData,
        param: {
          service: 'recycleapp',
          subservice: me.block.street,
        },
      },
      purmerend: {
        handler: getGarbageData,
        param: 'https://afvalkalender.purmerend.nl',
      },
      rd4: {
        handler: getRd4Data,
      },
      recycleapp: {
        handler: getGeneralData,
        param: {
          service: 'recycleapp',
          subservice: me.block.street,
        },
      },
      rmn: {
        handler: getGeneralData,
        param: {
          service: 'afvalstromen',
          subservice: 'rmn',
        },
      },
      rova: {
        handler: getGeneralData,
        param: 'rova',
      },
      rova2: {
        //new(?) API. However, ssl issues with expired certificates on Synology
        handler: getRovaData,
      },
      sudwestfryslan: {
        handler: getGeneralData,
        param: {
          service: 'afvalstromen',
          subservice: 'sudwestfryslan',
        },
      },
      suez: {
        handler: getGarbageData,
        param: 'https://inzamelwijzer.prezero.nl',
      },
      twentemilieu: {
        handler: getWasteApiData,
        param: '8d97bb56-5afd-4cbc-a651-b4f7314264b4',
      },
      uden: {
        handler: getGeneralData,
        param: {
          service: 'deafvalapp',
        },
      },
      veldhoven: {
        handler: getIcalData,
        param:
          'https://www.veldhoven.nl/afvalkalender/' +
          moment().format('YYYY') +
          '/' +
          zipcode +
          '-' +
          housenumber +
          '.ics',
      },
      venlo: {
        handler: getIcalData, //https://www.venlo.nl/trash-calendar/download/5912TN/3
        param:
          'https://www.venlo.nl/trash-calendar/download/' +
          zipcode +
          '/' +
          housenumber,
      },
      venray: {
        handler: getGeneralData,
        param: {
          service: 'afvalstromen',
          subservice: 'venray',
        },
      },
      vianen: {
        handler: getGeneralData,
        param: {
          service: 'ximmio',
          subservice: 'waardlanden',
        },
      },
      /*{
        handler: getIcalData,
        param:
          'https://www.vianen.nl/afval/afvalkalender/' +
          moment().format('YYYY') + '/' +
          zipcode +
          '-' +
          housenumber +
          '.ics',
      },*/
      waalre: {
        handler: getGeneralData,
        param: {
          service: 'afvalstromen',
          subservice: 'waalre',
        },
      },
      waardlanden: {
        handler: getGeneralData,
        param: {
          service: 'ximmio',
          subservice: 'waardlanden',
        },
      },
      /*  doesn''t work anymore
      zuidhorn: {
        handler: getZuidhornData,
        param: 'scrape',
      },
      zuidhornical: {
        handler: getZuidhornData,
        param: 'ical',
      },*/
    };
    if (!serviceProperties[me.block.company]) {
      infoMessage(
        garbageText('provider_not_found', 'Garbage provider not found') + ':',
        me.block.company
      );
      return $.Deferred().reject().promise();
    }
    return serviceProperties[me.block.company]
      .handler(me, serviceProperties[me.block.company].param)
      .then(function (data) {
        me.hasData = true;
        return addToContainer(me, data);
      })
      .catch(function () {
        console.error('Error loading garbage: ', me.block);
        if (!me.hasData)
          $(me.mountPoint + ' .state').text(
            garbageText('load_error', 'Error loading garbage data')
          );
        infoMessage(garbageText('load_error', 'Error loading garbage data'));
      });
  }
})();

Dashticz.register(DT_garbage);

//# sourceURL=js/components/garbage.js
