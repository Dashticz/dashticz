/* global SpotifyWebApi getRandomInt Cookies URLToArray language settings infoMessage*/
var SpotifyModule = (function () {
  var dataTimer = null;
  // Names come from Spotify (and from other people's playlists): escape them
  // before they go into HTML. Ids and URIs only keep their safe characters.
  function _esc(value) {
    return String(value === null || typeof value === 'undefined' ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function _id(value) {
    return String(
      value === null || typeof value === 'undefined' ? '' : value
    ).replace(/[^A-Za-z0-9:_-]/g, '');
  }
  var CUR_URI = window.location.href.split('#');
  var REDIRECT_URI = CUR_URI[0];

  var accessToken;
  var userinfo;
  var spotifyApi = new SpotifyWebApi();
  var columndiv;
  var spotVolume;

  function _getSpotify(columndiv, block) {
    var random = getRandomInt(1, 100000);
    block = block || {};
    var fixedHeight = parseInt(block.height, 10) || 120;
    var heightClass = fixedHeight > 0 ? ' fixedheight' : '';
    var heightStyle =
      fixedHeight > 0 ? 'height:' + fixedHeight + 'px !important;' : '';
    var width = Math.max(1, Math.min(12, parseInt(block.width, 10) || 4));
    if (
      typeof Cookies.get('spotifyToken') !== 'undefined' ||
      typeof CUR_URI[1] !== 'undefined'
    ) {
      if (typeof CUR_URI[1] !== 'undefined') {
        var hash = URLToArray(CUR_URI[1]);
        Cookies.set('spotifyToken', hash.access_token, { sameSite: 'Lax' });
        window.location.href = CUR_URI[0];
      }
      accessToken = Cookies.get('spotifyToken');
      spotifyApi.setAccessToken(accessToken);

      var html =
        '<div data-id="spotify" class="mh dt_block col-xs-' +
        width +
        ' transbg containsspotify containsspotify' +
        random +
        heightClass +
        '" style="' +
        heightStyle +
        'padding:0px !important;">';
      // Spotify is in getWidgetTitle()'s titleKeys (js/dashticz.js), so the
      // Widget Editor's Icon/Title checkboxes save block.icon/block.title
      // (or block.image, for its Icon field's "Image" source) correctly,
      // but this renderer never painted them at all. .col-icon/.icon,
      // .col-icon img and .dt_title reuse getColIcon()'s/renderTitle()'s
      // own markup purely so a theme's icon-size/title rules apply here
      // too. block.icon and block.image are mutually exclusive.
      var showTitle = !block.hide_title && block.title;
      if (block.icon || block.image || showTitle) {
        html += '<div class="dt-simple-header">';
        if (block.icon)
          html +=
            '<div class="col-icon"><em class="' +
            block.icon +
            ' icon"></em></div>';
        if (block.image)
          html +=
            '<div class="col-icon"><img src="img/' +
            block.image +
            '" class="icon"/></div>';
        if (showTitle)
          html += '<div class="dt_title">' + block.title + '</div>';
        html += '</div>';
      }
      html += '<div id="current"></div>';

      html +=
        '<a class="change"  onclick="SpotifyModule.createPlaylistsDlg(' +
        random +
        ');">' +
        language.misc.spotify_select_playlist +
        ' &raquo;</a>';
      html +=
        '<select class="devices" name="spotify-device" onchange="SpotifyModule.changeDevice(this.value);"></select>';

      html += '</div>';
      $(columndiv).append(html);
      _getMe();
      // One poll timer: drawing the block again replaces it, and it stops
      // when the block is gone.
      clearInterval(dataTimer);
      dataTimer = setInterval(function () {
        if (!$(columndiv + ' #current').length) {
          clearInterval(dataTimer);
          return;
        }
        _getData(columndiv, random);
      }, 2000);
    } else if (!settings['spot_clientid']) {
      console.log('Enter your Spotify ClientID in CONFIG.JS');
      $(columndiv).append(
        '<div data-id="spotify" class="mh dt_block col-xs-' +
          width +
          ' transbg containsspotify' +
          heightClass +
          '" style="' +
          heightStyle +
          '"><div class="dt_state">Spotify ClientID ontbreekt.</div></div>'
      );
      infoMessage(
        'Spotify:',
        'Enter your Spotify ClientID in settings or delete spotify block in your CONFIG.js',
        10000
      );
    } else {
      var url = _getLoginURL();
      window.location.href = url;
    }
  }

  function _getMe() {
    spotifyApi.getMe(function (err, user) {
      if (!err) userinfo = user;
      else {
        console.error('Error getting Spotify user info. Retry in 5 seconds');
        console.error(err.status);
        if (err.status == 401) {
          //token expired or not authorized
          console.log('token expired');
          var url = _getLoginURL();
          window.location.href = url;
          return;
        }
        setTimeout(function () {
          _getMe();
        }, 5000);
      }
    });
  }
  // Todo: columndiv and rand currently are unused

  // eslint-disable-next-line no-unused-vars
  function _getData(columndiv, rand) {
    if ($('select.devices option').length === 0)
      $('select.devices').html(
        '<option>' + language.misc.spotify_select_device + '</option>'
      );
    if (typeof userinfo == 'undefined') {
      console.error('no valid user info');
      return;
    }
    spotifyApi.getMyDevices(function (err, data) {
      if (err) {
        // Only an expired/missing token needs a new login; rate limits or
        // network errors must not send the dashboard away.
        if (err.status == 401) window.location.href = _getLoginURL();
        else console.error('Spotify getMyDevices error ' + err.status);
      } else {
        var devices = data.devices;
        var sel = '';
        for (var d in devices) {
          $('select.devices').show();
          $('a.change').show();

          sel = '';
          if (devices[d]['is_active']) {
            sel = 'selected';
          }
          if (!devices[d]['is_restricted']) {
            if (
              $('select.devices option[value="' + devices[d]['id'] + '"]')
                .length === 0
            ) {
              $('select.devices').append(
                '<option value="' +
                  _esc(devices[d]['id']) +
                  '" ' +
                  sel +
                  '>' +
                  _esc(devices[d]['name']) +
                  '</option>'
              );
            }
          }
        }

        _getCurrentTrack();
      }
    });
  }

  function _createPlaylistsDlg(rand) {
    spotifyApi.getUserPlaylists(function (err, playlists) {
      if (err) {
        infoMessage('Spotify getUserPlahylists error ' + err.status, '', 4000);
        console.error('Spotify getUserPlahylists error ' + err.status);
        return;
      }
      var html =
        '<div class="modal fade" id="spotify_' +
        rand +
        '" tabindex="-1" role="dialog" aria-labelledby="myModalLabel" aria-hidden="true">';
      html += '<div class="modal-dialog modal-spotify">';
      html += '<div class="modal-content">';
      html += '<div class="modal-header">';
      html +=
        '<button type="button" class="close" data-dismiss="modal" aria-hidden="true">&times;</button>';
      html += '</div>';
      html +=
        '<div class="modal-body" style="padding-left:15px;"><div class="row list">';

      for (var p in playlists.items) {
        if (
          typeof playlists.items[p] !== 'undefined' &&
          typeof playlists.items[p]['uri'] !== 'undefined' &&
          typeof playlists.items[p]['images'][0] !== 'undefined'
        ) {
          html += '<div class="col-lg-3 col-md-4 col-sm-6">';
          html += '<div class="spotlist">';
          html +=
            '<div class="col-xs-4" style="padding:0px;"><a onclick="SpotifyModule.getPlayList(\'' +
            _id(playlists.items[p]['owner']['id']) +
            "','" +
            _id(playlists.items[p]['id']) +
            '\');"><img src="' +
            _esc(playlists.items[p]['images'][0]['url']) +
            '" /></a></div>';
          html += '<div class="col-xs-8 spotify-info" >';
          html +=
            '<a onclick="SpotifyModule.getPlayList(\'' +
            _id(playlists.items[p]['owner']['id']) +
            "','" +
            _id(playlists.items[p]['id']) +
            '\');">' +
            _esc(playlists.items[p]['name']) +
            '</a><br />';
          html +=
            '<a onclick="SpotifyModule.getTrackList(\'' +
            _id(playlists.items[p]['owner']['id']) +
            "','" +
            _id(playlists.items[p]['id']) +
            "','" +
            columndiv +
            '\');"><em>Tracks: ' +
            playlists.items[p]['tracks']['total'] +
            '</em></a></div>';
          html += '</div>';
          html += '</div>';
        }
      }

      html +=
        '</div><div class="row tracks" style="display:none;"></div><br /><br /></div>';
      html += '</div>';
      html += '</div>';
      html += '</div>';

      $('body').append(html);
      $('#spotify_' + rand).on('hidden.bs.modal', function () {
        $(this).data('bs.modal', null);
      });

      $('#spotify_' + rand).modal();
    });
  }

  function _getCurrentTrack() {
    //		spotifyApi.getMyCurrentPlayingTrack(function(err, currently) {
    spotifyApi.getMyCurrentPlaybackState(function (err, currently) {
      if (
        !err &&
        currently &&
        currently.item !== null &&
        typeof currently.item !== 'undefined'
      ) {
        _getCurrentHTML(currently, 'currentlyPlaying');
      }
    });
  }

  function _changeDevice(deviceID) {
    var deviceIDs = [];
    deviceIDs.push(deviceID);
    spotifyApi.transferMyPlayback(deviceIDs, {}, function () {});
  }
  function _getCurrentHTML(currently, typeAction) {
    var item = currently.item;
    spotVolume = Number(currently.device.volume_percent);
    if (typeof typeAction === 'undefined') typeAction = false;

    var html = '';
    if (typeof item.album !== 'undefined') {
      html += '<div class="current_image">';
      html += '<img src="' + _esc((item.album.images[0] || {}).url) + '" />';
      html += '</div>';
    } else {
      html += '<div class="current_image">';
      html += '<img src="' + _esc((item.images[0] || {}).url) + '" />';
      html += '</div>';
    }

    html += '<div class="current_info">';

    if (typeof item.artists !== 'undefined') {
      html += '<div class="current_artist">';
      html += _esc(item.artists[0].name);
      html += '</div>';
    }

    if (typeof item.name !== 'undefined') {
      html += '<div class="current_track">';
      html += _esc(item.name);
      html += '</div>';
    }

    if (typeof item.album !== 'undefined') {
      html += '<div class="current_album">';
      html += '<em>' + _esc(item.album.name) + '</em>';
      html += '</div>';
    }

    html += '<div>';
    if (userinfo.product !== 'premium') {
      html +=
        '<em>Playback functions of Spotify are only working when you have a premium subscription!</em>';
    } else {
      $('a.change').show();
      $('select.devices').show();

      if (currently.is_playing) {
        html +=
          '<a class="spotpause" href="javascript:SpotifyModule.trackAction(\'Pause\');"><em class="fas fa-pause-circle fa-small"></em></a> ';
        html +=
          '<a class="spotplay" style="display:none;" href="javascript:SpotifyModule.trackAction(\'Play\');"><em class="fas fa-play-circle fa-small"></em></a> ';
      } else {
        html +=
          '<a class="spotpause" style="display:none;" href="javascript:SpotifyModule.trackAction(\'Pause\');"><em class="fas fa-pause-circle fa-small"></em></a> ';
        html +=
          '<a class="spotplay" href="javascript:SpotifyModule.trackAction(\'Play\');"><em class="fas fa-play-circle fa-small"></em></a> ';
      }
      html +=
        '<a href="javascript:SpotifyModule.trackAction(\'Forward\');"><em class="fas fa-arrow-circle-right fa-small"></em></a>';

      html += '&nbsp;&nbsp;';

      if (currently.shuffle_state) {
        html +=
          '<a id="shuffle" href="javascript:SpotifyModule.trackAction(\'ShuffleOff\');"><em class="fas fa-random fa-small"></em></a> ';
      } else {
        html +=
          '<a id="shuffle" class="shuffleoff" href="javascript:SpotifyModule.trackAction(\'ShuffleOn\');"><em class="fas fa-random fa-small"></em></a> ';
      }
      html += '&nbsp;&nbsp;';
      html +=
        '<a href="javascript:SpotifyModule.trackAction(\'VolumeDown\');"><em class="fas fa-minus-circle fa-small"></em></a>';
      html += '&nbsp;';
      html +=
        '<a href="javascript:SpotifyModule.trackAction(\'VolumeUp\');"><em class="fas fa-plus-circle fa-small"></em></a>';

      html += '</div>';
    }

    html += '</div>';

    $('.containsspotify #current').html(html);
  }

  function _trackAction(action) {
    if (action == 'Play') {
      spotifyApi.play(function () {
        $('.spotpause').show();
        $('.spotplay').hide();
      });
    }
    if (action == 'Pause') {
      spotifyApi.pause(function () {
        $('.spotpause').hide();
        $('.spotplay').show();
      });
    }
    if (action == 'Forward') {
      spotifyApi.skipToNext(function () {
        _getCurrentTrack();
      });
    }
    if (action == 'Rewind') {
      spotifyApi.skipToPrevious(function () {
        _getCurrentTrack();
      });
    }
    if (action == 'VolumeDown') {
      spotVolume = Math.max(0, spotVolume - 10);
      spotifyApi.setVolume(spotVolume, {});
    }
    if (action == 'VolumeUp') {
      spotVolume = Math.min(100, spotVolume + 10);
      spotifyApi.setVolume(spotVolume, {});
    }
    if (action == 'ShuffleOn') {
      spotifyApi.setShuffle(true, {});
      $('#shuffle').removeClass('shuffleoff');
    }
    if (action == 'ShuffleOff') {
      spotifyApi.setShuffle(false, {});
      $('#shuffle').addClass('shuffleoff');
    }
  }

  function _getPlayList(owner, id) {
    spotifyApi.getPlaylist(id, null, function (err, playlist) {
      spotifyApi.play(
        {
          context_uri: playlist.uri,
        },
        function () {
          $('.modal,.modal-backdrop').remove();
        }
      );
    });
  }

  function _getTrack(track) {
    spotifyApi.play({ uris: [track] }, function () {
      $('.modal,.modal-backdrop').remove();
    });
  }

  function _getLoginURL(scopes) {
    if (typeof scopes === 'undefined') {
      scopes = [
        'user-read-email',
        'user-read-currently-playing',
        'user-read-playback-state',
        'user-read-recently-played',
        'user-modify-playback-state',
        'playlist-read-private',
        'user-read-private',
        'streaming',
      ];
    }

    return (
      'https://accounts.spotify.com/authorize?client_id=' +
      settings['spot_clientid'] +
      '&redirect_uri=' +
      encodeURIComponent(REDIRECT_URI) +
      '&scope=' +
      encodeURIComponent(scopes.join(' ')) +
      '&response_type=token'
    );
  }

  function _showPlaylists() {
    $('div.modal-body .row.list').show();
    $('div.modal-body .row.tracks').html('').hide();
  }

  function _getTrackList(owner, id) {
    spotifyApi.getPlaylist(id, null, function (err, tracks) {
      tracks = tracks.tracks;

      var html =
        '<div class="col-md-12"><div class="spotback"><a onclick="SpotifyModule.showPlaylists();">&laquo; ' +
        language.misc.spotify_back_to_playlist +
        '</a></div></div>';
      for (var t in tracks.items) {
        if (
          typeof tracks.items[t]['track'] !== 'undefined' &&
          typeof tracks.items[t]['track']['uri'] !== 'undefined'
        ) {
          html += '<div class="col-lg-3 col-md-4 col-sm-6">';
          html += '<div class="spottrack">';
          html +=
            '<div style="margin:10px;"><a onclick="SpotifyModule.getTrack(\'' +
            _id(tracks.items[t]['track']['uri']) +
            '\');"><strong>' +
            _esc(tracks.items[t]['track']['artists'][0]['name']) +
            '</strong><br />' +
            _esc(tracks.items[t]['track']['name']) +
            '</a></div>';
          html += '</div>';
          html += '</div>';
        }
      }
      $('div.modal-body .row.list').hide();
      $('div.modal-body .row.tracks').html(html).show();
    });
  }

  //Expose public functions
  return {
    getSpotify: _getSpotify,
    changeDevice: _changeDevice,
    getPlayList: _getPlayList,
    getTrackList: _getTrackList,
    showPlaylists: _showPlaylists,
    trackAction: _trackAction,
    getTrack: _getTrack,
    createPlaylistsDlg: _createPlaylistsDlg,
  };
})();

//Wrapper function to stay compatible with current module system
// eslint-disable-next-line no-unused-vars
function getSpotify(columndiv, block) {
  return SpotifyModule.getSpotify(columndiv, block);
}
