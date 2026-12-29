Release Notes
=============

v4.2269 (29-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: the street fades in from the left edge, so the first houses are hidden and the next ones become visible gradually, by day and at night.

v4.2268 (29-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: the first houses at the left of the street are more visible, by day and at night.

v4.2267 (29-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: the houses in the street by day are 50% transparent instead of 75%.

v4.2266 (29-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: the houses in the street by day are 75% transparent, so they stay in the background.

v4.2265 (28-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: the street in the moving background follows the sun. By day, from sunrise to sunset, the houses have bright colors and the lamps are off; at night the street is dark as before, now with stars. The background of the tile stays black.

v4.2264 (28-12-2026)
----------------------

* **Enhancements**

  * Weather Info: at night a few random stars sparkle, each on its own rhythm.

v4.2263 (28-12-2026)
----------------------

* **Enhancements**

  * Weather Info: the stars at night sparkle more often (two stars take turns, each every three seconds).

v4.2262 (28-12-2026)
----------------------

* **Enhancements**

  * Weather Info: the half sun on a partly cloudy day is more transparent (70% of the first design).

v4.2261 (28-12-2026)
----------------------

* **Enhancements**

  * Weather Info: the half sun on a partly cloudy day is 10% less transparent.

v4.2260 (28-12-2026)
----------------------

* **Enhancements**

  * Weather Info: a partly cloudy day shows a soft half sun at the top edge behind the clouds, above the middle of the tile.

v4.2259 (28-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: the bins in the moving background are 40% larger on the days without the garbage truck.

v4.2258 (28-12-2026)
----------------------

* **Enhancements**

  * Weather Info: the sparkling star at night now appears twice as often (every four seconds instead of every eight).

v4.2257 (28-12-2026)
----------------------

* **Enhancements**

  * Weather Info: after sunset the sun becomes a crescent moon with stars that drift slowly by; with an overcast sky the stars stand still behind the drifting clouds; now and then one star sparkles. Day and night of a chosen station follow the position of the sun.

v4.2256 (28-12-2026)
----------------------

* **Fixes**

  * Weather Info: the chosen weather station is kept after saving and reopening the settings (a saved station was reset because it was not in the station list yet).

v4.2255 (28-12-2026)
----------------------

* **Enhancements**

  * Weather Info: the sun in the moving background fades smoothly to black at the right edge of the tile.

v4.2254 (28-12-2026)
----------------------

* **Enhancements**

  * Weather Info: three more suns for the moving background (many sparks, ring of rays and soft beams on the horizon), chosen in Device Config, and the settings of the weather tile are grouped under headings (location, text, display, moving background, refresh).

v4.2253 (28-12-2026)
----------------------

* **Enhancements**

  * Weather Info: choose a weather station from a list of the stations near the location; a chosen station gives its own temperature, wind, description and icon.

v4.2252 (28-12-2026)
----------------------

* **Fixes**

  * Weather Info: the weather icon in the line of text is centered vertically in that line.

v4.2251 (28-12-2026)
----------------------

* **Enhancements**

  * Weather Info tile: the weather description and icon now come from Open-Meteo, a weather model for your exact location, instead of the nearest Buienradar station. Temperature, wind and the rain forecast stay with Buienradar. When Open-Meteo cannot be reached, the description of the station is used.

v4.2249 (27-12-2026)
----------------------

* **Bug fixes**

  * Multi-device blocks: clicking a block that combines several devices (for example a temperature and its setpoint) now opens one graph with all of those devices, instead of only the graph of the main device (Dashticz issue 1442).

v4.2248 (27-12-2026)
----------------------

* **Bug fixes**

  * Setpoint devices: recognised case-insensitively and by Type Setpoint/Thermostat, so they can be added to a temperature cluster on more Domoticz versions; a Setpoint tile now opens its graph when you click the icon or the text.

v4.2247 (27-12-2026)
----------------------

* **Bug fixes**

  * Setpoint devices (Dashticz issue 1442): in a multi-device block the setpoint now opens its own graph on click, and a setpoint device can be added to a temperature cluster and shows its set value.

v4.2246 (27-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: three new moving backgrounds in the Widget Config, next to None and the silhouette of a truck: an evening street, a garbage truck that empties the bin, and a line drawing. The bins have the color of the waste type. The transparency of the background and of the truck with the bins can be set separately.

v4.2245 (27-12-2026)
----------------------

* **Enhancements**

  * Parcel Tracker: a moving background while a package is on its way, chosen in the Widget Config: a delivery van in an evening street, as a line drawing, or in a landscape. The transparency of the background and of the van can be set separately. After delivery the tile shows a package with a check mark for the rest of the day.

v4.2244 (27-12-2026)
----------------------

* **Bug fixes**

  * Traffic information: the font size setting now also applies to the road number (it stayed at 12px).

v4.2243 (27-12-2026)
----------------------

* **Enhancements**

  * 112 Meldingen and Traffic information: the Widget Config now has the display options Data (hide the messages) and Update (show the update time) next to Icon, Title and Background. Reverse is not offered because these widgets have no on/off state to reverse.

v4.2241 (27-12-2026)
----------------------

* **Enhancements**

  * Log: a Device Config save names the device and uses the screen labels: Saved Device Config (CONFIG.js) - device "Woonkamer Blok" [492]: Layout was 4, now 2.

v4.2240 (27-12-2026)
----------------------

* **Enhancements**

  * Log: a saved configuration is described in plain words: Saved Device Config (CONFIG.js) - block device_492: compactLayout was 4, now 2. It names the screen that saved it instead of the PHP script.

v4.2239 (27-12-2026)
----------------------

* **Fixes**

  * Log: the time of every line is shown in the local time of the browser (it was UTC, one hour early in the Netherlands in winter).

v4.2238 (27-12-2026)
----------------------

* **Fixes**

  * Log: the device-editor comment lines and the block move after a save are no longer logged as changes, so a Device Config save shows only the changed property (blocks['device_492']: compactLayout 4 -> 2).

v4.2237 (27-12-2026)
----------------------

* **Enhancements**

  * Log: a saved configuration now lists each changed setting or block by name with the old and new value (for example blocks['device_492']: width 3 -> 4); passwords, tokens and keys are hidden. Reading data from Domoticz (getdevices, getscenes, ...) is only logged at level debug, so the log is no longer flooded at level action.

v4.2236 (27-12-2026)
----------------------

* **Enhancements**

  * Log: a widget that fetches information (a bridge or another site, also a POST such as LMS) writes one short line at level action (Fetched [name]: address, once per 5 minutes); level debug adds a detail line with method, status, duration and size. No query values, keys or tokens.

v4.2235 (27-12-2026)
----------------------

* **Enhancements**

  * Log: widgets that fetch information (a bridge or another site) are written to the log at level debug, once per address per 5 minutes, without query values, keys or tokens.

v4.2234 (27-12-2026)
----------------------

* **Enhancements**

  * Log: every save of a configuration screen (Settings, Device Config, Widget Config, Layout Editor, custom CSS, Device Rules) is written to the log with the lines that changed. Passwords, tokens and keys stay masked.

v4.2233 (27-12-2026)
----------------------

* **Fixes**

  * 112 Meldingen and Traffic information: the font size is now saved by the Widget Config and applied to the messages.

v4.2232 (27-12-2026)
----------------------

* **Enhancements**

  * Device Config: the Text options come right under the display options, before the layout settings, and the icon per level of the Selector Switch is shown three per line.

v4.2231 (27-12-2026)
----------------------

* **Enhancements**

  * 112 Meldingen and Traffic information: a font size (px) setting in the Widget Config, stored as the block parameter fontsize.

v4.2230 (27-12-2026)
----------------------

* **Fixes**

  * Configuration dialogs stay within the screen: the footer is always visible, only the body scrolls, and there is no empty strip at the bottom. Active tiles use a slightly darker blue.

v4.2229 (27-12-2026)
----------------------

* **Fixes**

  * Configuration dialogs: the label on an active (blue) icon tile is white and readable.

v4.2228 (27-12-2026)
----------------------

* **Enhancements**

  * Layout Editor toolbar and the Add items tiles use the same light glass look as the other configuration dialogs.

v4.2227 (27-12-2026)
----------------------

* **Enhancements**

  * Configuration dialogs: icon buttons are raised light glass tiles with a dark solid glyph; the active one uses the blue gradient (SOGo look).

v4.2226 (27-12-2026)
----------------------

* **Enhancements**

  * Configuration dialogs: one uniform, compact glass look for Settings, Device Config, Widget Config and all Add dialogs (css/config-layout.css): labels above fields, rounded fields, blue switches, checkboxes and icon buttons, and soft blue/red add/remove buttons.

v4.2225 (27-12-2026)
----------------------

* **Enhancements**

  * Compact Selector Switch: a new picture of the roller shutter: a window with a view and a translucent sun screen in front of it. Layout 4 has the same cloth instead of slats.

v4.2224 (27-12-2026)
----------------------

* **Fixes**

  * Compact Selector Switch layouts 2, 3 and 4: a roller shutter without a chosen icon shows a picture that follows its position, instead of a question mark.

v4.2223 (26-12-2026)
----------------------

* **Code**

  * Merged the dependency updates of master (4.2222) into the artifact branch.

v4.2221 (26-12-2026)
----------------------

* **Enhancements**

  * LMS widget layout 2: the background of the favorites list is 50% transparent.

v4.2220 (26-12-2026)
----------------------

* **Enhancements**

  * Weather Info: the height of the rain wave is linear in the rain intensity: full height at 20 mm/h, half height at 10 mm/h.

v4.2219 (26-12-2026)
----------------------

* **Enhancements**

  * Weather Info: the rain wave reaches its full height at 20 mm/h (was about 27 mm/h).

v4.2218 (26-12-2026)
----------------------

* **Enhancements**

  * Weather Info: the rain wave is drawn at 60% of its former height.

v4.2217 (26-12-2026)
----------------------

* **Fixes**

  * Weather Info: the rain wave stays out of sight while it is still dry and only rises from the moment rain is expected, so it no longer looks like it is already raining.

v4.2216 (26-12-2026)
----------------------

* **Fixes**

  * Weather Info: the full rain text (for example 'rain expected at ...') is no longer cut off with an ellipsis when the tile has room; the rain block now follows the text width when there are no bars.

v4.2215 (26-12-2026)
----------------------

* **Enhancements**

  * Compact Selector Switch (Modern Dark): a Layout setting for two to four levels, replacing Style: 1 = a picture of the roller shutter per level (icon off by default), 2 = sliding switch, 3 = one bar with the state as a pill, 4 = roller shutter as moving background, or separate buttons.

v4.2214 (26-12-2026)
----------------------

* **Enhancements**

  * Compact Selector Switch (Modern Dark): a Style setting for two to four levels: buttons, a sliding switch, or buttons with a picture of the roller shutter in that position.

v4.2213 (26-12-2026)
----------------------

* **Enhancements**

  * Compact Selector Switch (Modern Dark): two to four levels, such as Open/Half/Dicht of a roller shutter, are one switch over the full width of the tile, with a knob that slides to the chosen level.

v4.2212 (26-12-2026)
----------------------

* **Enhancements**

  * LMS widget layout 2: larger ON/OFF pill, and the title and artist line is 2 px larger.

v4.2211 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget: new layout 3 with one bin and a calendar block (day and month) per pickup.

v4.2210 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget: the layout and the other display options (switch time, days ahead, collection time, background, icon and color switches) are now saved per tile, so a Garbage tile on another screen can look different. Address and company stay shared. A tile without its own options follows the global settings as before. Saving a new tile without choosing row colors no longer makes its text black.

v4.2209 (26-12-2026)
----------------------

* **Fixes**

  * Garbage widget layout 1: the panels no longer run past the bottom of the tile on screens with the stacked mobile layout, and there is equal space around them and more room around the text.

v4.2208 (26-12-2026)
----------------------

* **Fixes**

  * Garbage widget: the bin next to the text is visible again for blocks that use the older templates (block option layout 0 or 2).

v4.2207 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 1: the bins and the text scale with the tile, so they also fit a low tile, and each pickup has its own borderless panel. The theme offset and a Bin scale above 100% no longer push the bins over the text.

v4.2206 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 1: the pickups are shown side by side, each with its own 3D bin in the color of the waste type, the type above the bin and the day below it.

v4.2205 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 1: each pickup is a calendar block (day and month in the color of the waste type) with the type and the day to the right, next to the 3D bin.

v4.2204 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 1: the bin icon is now the same 3D bin as in layout 2, in the color of the first pickup (grey when Use icon colors is off). The Bin scale setting still works.

v4.2203 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: the pulse of the arrow is twice as slow.

v4.2202 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: a little room at the right edge, so the pulse rings of the arrow are not cut off.

v4.2201 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: the pulse of the arrow on the day before is much clearer: two rings and a beating circle.

v4.2200 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: the arrow on the day before is an arrow in a circle with a soft ring that pulses.

v4.2199 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: the dotted road line now runs right under the wheels of the bin, so the bin and the truck stand on it.

v4.2198 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: the check mark and a new still arrow to the right (replacing the Put out text) are aligned to the right of the tile.

v4.2197 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: all text on one line (Tomorrow : GFT and Put out), with a size that follows the room next to the bin.

v4.2196 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: moving background with a garbage truck that slowly drives by (settings: Layout 2: moving background and background speed), the wavy line and the exclamation icon are gone, and the Put out text is aligned to the right.

v4.2195 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: the bin uses the full height of the tile, and the moving arrow is replaced by a still exclamation badge next to Put out.

v4.2194 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: bigger bin and text limits, so the card also fills larger tiles such as 8x5.

v4.2193 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: the line (Tomorrow : GFT) and the status (Put out or the check mark) now sit next to each other, so the text can be bigger. The status moves below only when the tile is too narrow.

v4.2192 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: the tile is filled by the card (bigger bin and text), the bin has exactly the color of the waste type, and the colored glow is gone.

v4.2191 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: new look with a 3D bin in the color of the waste type (leaf for GFT, recycling sign for the rest), an arrow and Put out the day before, and a check mark and Emptied after the collection time. New setting Layout 2: collection time (default 12:00).

v4.2190 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: new setting Days ahead to show the container more than one day before the collection day (default 1). Days further away show the weekday name.

v4.2189 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget layout 2: outside the window the tile stays empty (no next pickup is shown any more).

v4.2188 (26-12-2026)
----------------------

* **Enhancements**

  * Garbage widget: new layout 2 shows only the next container as a card with a graphic bin in the color of the waste type. It shows tomorrow's container from 16:00 the day before until 16:00 on the collection day, after that the tile stays empty until the next window opens. The switch time is a setting (Layout and Layout 2: switch time in the Garbage widget settings).

v4.2187 (26-12-2026)
----------------------

* **Enhancements**

  * LMS widget: choose a moving background for the tile, in both layouts: nine equalizer styles or none. Speed, brightness, number of bars and yellow/red peaks are settings in Device Config. Layout 2 tiles that had the moving background now show the thin lines.
v4.2222 (26-12-2026)
----------------------

* **Code**

  * Dependencies: updated @babel/core, @playwright/test, globals, sass-loader and webpack (minor and patch updates).

v4.2186 (25-12-2026)
----------------------

* **Enhancements**

  * Tablet widget: sparks that fly to the battery ring replace the green wave while the charger is on. The color is still the CSS variable --tablet-charging-color.

v4.2185 (25-12-2026)
----------------------

* **Enhancements**

  * Parcel Tracker widget: new setting Vertical (top, middle, bottom) as icon buttons, and the settings are grouped under Accounts, Display and Icons and colors.

v4.2184 (25-12-2026)
----------------------

* **Enhancements**

  * Home Connect widget: the Vertical alignment setting in Device Config uses icon buttons (top, middle, bottom), like the other tiles.

v4.2183 (25-12-2026)
----------------------

* **Enhancements**

  * Home Connect widget: new setting Vertical alignment (top, middle or bottom) in Device Config, to place the rows in the tile.

v4.2182 (25-12-2026)
----------------------

* **Enhancements**

  * Weather Info widget: tidier settings in Device Config, each switch has the setting that belongs to it next to it.

v4.2181 (25-12-2026)
----------------------

* **Enhancements**

  * Weather Info widget: Device Config only shows the settings that apply to the chosen layout. The text parts appear with the classic layout only.

v4.2180 (25-12-2026)
----------------------

* **Enhancements**

  * Weather Info widget: the sun in the background gives off small sparks of light that float to the left.

v4.2179 (25-12-2026)
----------------------

* **Enhancements**

  * Weather Info widget: new settings Show weather icon and Background speed (percent) in Device Config. Without the weather icon the background shows the sun, or the moon and stars at night.

v4.2178 (25-12-2026)
----------------------

* **Enhancements**

  * Weather Info widget: the moving background is much slower.

v4.2177 (25-12-2026)
----------------------

* **Enhancements**

  * New clock type Glass clock: the time in large glass digits with a soft glow, and the weekday, the date and the seconds next to it. It is low and wide and scales to the size of its block. The color is the CSS variable --glassclock-color.

v4.2176 (25-12-2026)
----------------------

* **Enhancements**

  * Weather Info widget: the moving background for cloudy weather shows drifting clouds, a few when it is partly cloudy and more when it is overcast. The wind lines only appear from wind force 5.

v4.2175 (25-12-2026)
----------------------

* **Enhancements**

  * Weather Info widget: no moving background with a clear sky while it stays dry; the sunbeams are removed.

v4.2174 (25-12-2026)
----------------------

* **Enhancements**

  * Weather Info widget: the moving background for sunny weather has more and thinner sunbeams.

v4.2173 (25-12-2026)
----------------------

* **Enhancements**

  * Weather Info widget: new option Moving background (card layout). It follows the weather: rain, snow, sunbeams, fog, or wind lines that move with the wind force. Expected rain is shown as a wave, low for light rain and up behind the text for heavy rain; without rain there is no wave.
  * Weather Info widget: new weather icons Glass, large animated icons that look like frosted glass.

v4.2172 (25-12-2026)
----------------------

* **Enhancements**

  * Tablet widget: a green wave as high as the battery level moves behind the tile while the charger is on. The color is the CSS variable --tablet-charging-color.
  * Tablet widget: the title and the On/Off pill have the same size as on the other tiles.

v4.2171 (25-12-2026)
----------------------

* **Enhancements**

  * Thermostat widget: the floor temperature has its icon on the left with the text next to it, like the other information blocks.

v4.2170 (25-12-2026)
----------------------

* **Enhancements**

  * LMS widget layout 2: optional moving background, green glowing lines that move while music plays (Device Config). The color is the CSS variable --lms-visualizer-color.

v4.2169 (25-12-2026)
----------------------

* **Enhancements**

  * LMS widget layout 2: the buttons and the favorites dropdown stand at the bottom of the tile and the now playing line is centered vertically above them.

v4.2168 (25-12-2026)
----------------------

* **Enhancements**

  * Thermostat widget: the - / + and setpoint row stands at the bottom of the tile and the information row is centered vertically above it.

v4.2167 (25-12-2026)
----------------------

* **Enhancements**

  * Thermostat widget: the - / + and setpoint row is centered vertically in the tile.

v4.2166 (25-12-2026)
----------------------

* **Enhancements**

  * LMS widget layout 2: the buttons and the favorites dropdown are centered vertically in the tile.

v4.2165 (25-12-2026)
----------------------

* **Enhancements**

  * LMS widget layout 2: the buttons and the favorites dropdown are aligned to the bottom of the tile.

v4.2164 (25-12-2026)
----------------------

* **Enhancements**

  * Thermostat widget: the - / + and setpoint row is aligned to the bottom of the tile.

v4.2163 (25-12-2026)
----------------------

* **Enhancements**

  * LMS widget layout 2: the favorites dropdown shows the favorite that is playing.

v4.2162 (25-12-2026)
----------------------

* **Enhancements**

  * The divider line inside the thermostat and Husqvarna tiles is lighter. Its colour is now the CSS variable --divider-color, which can be used by all tiles and widgets.

v4.2161 (25-12-2026)
----------------------

* **Enhancements**

  * Husqvarna widget: the location is aligned like the floor temperature of the thermostat, right aligned against the dividing line with the icon at its right edge.

v4.2160 (25-12-2026)
----------------------

* **Enhancements**

  * Tablet widget: the On/Off pill of the charger is bigger and stands apart from the option buttons. On a narrow tile the option buttons show an icon instead of a cut off name.

v4.2159 (25-12-2026)
----------------------

* **Enhancements**

  * Tablet widget: new layout. The title stays at the top right with the charger state as a small On/Off pill under it, the next switch percentage is on the left and the option buttons are in two equal columns.

v4.2158 (25-12-2026)
----------------------

* **Enhancements**

  * LMS: the pause button is removed from layout 2.

v4.2157 (25-12-2026)
----------------------

* **Enhancements**

  * LMS: the previous and next buttons are removed.
  * LMS: Player controls (Device Config) also hides the play, pause, stop and volume buttons of layout 2.
  * LMS: layout 2 leaves out the player name when the block shows its title, so the block can be lower.

* **Fixes**

  * LMS: the layout chosen in Device Config is saved.

v4.2156 (25-12-2026)
----------------------

* **Enhancements**

  * LMS: new Layout 2 with an ON/OFF pill, play, pause, stop and volume buttons, a now playing line and a favorites selector. Choose the layout per block in Device Config (``layout: 2``); layout 1 is unchanged.

v4.2155 (24-12-2026)
----------------------

* **Fixes**

  * Weather: blocks work again after the shared request change in 4.2154.

v4.2154 (24-12-2026)
----------------------

* **Fixes**

  * A second block for the same device now also triggers its on/off actions (sound, message, popup, slide).
  * Switch commands are no longer refused while the websocket reconnects.
  * A failed OAuth token refresh is retried after a minute.
  * FlipClock: the timer is stopped when the block is removed.
  * Fullscreen icon: one click handler, however often the icon is built.

* **Code**

  * Device Rules: the editor wrapper no longer retries every 5 seconds forever.
  * Weather: blocks with the same location and provider share one request.
  * Fewer DOM queries per device update.

v4.2153 (24-12-2026)
----------------------

* **Fixes**

  * Graph: ``gradients`` works again with Chart.js 4, and the ``interval`` option is applied.
  * Dial: ``DT_dial.make`` is available again, so an on/off dial or an Evohome dial redraws directly after a command.
  * Sonarr: the list keeps refreshing, also after a failed request.
  * Garbage and XMLTV TV guide: a failed refresh keeps the old data on screen instead of showing Loading.
  * iCal bridge: a calendar that is not valid UTF-8 no longer gives an empty reply.
  * Battery level icon, Evohome hot water hold and the public transport destination filter.

* **Code**

  * LMS and Garbage config helpers watch the DOM instead of polling every 500 ms.

v4.2152 (24-12-2026)
----------------------

* **Code**

Dependencies: update postcss-selector-parser to 7.2.1 (dev dependency, lock file only).

v4.2151 (24-12-2026)
----------------------

* **Fixes**

Review fixes for the restyle: the Toon/Thermostat setting Dim the icon (toondim) can now be set in the device editor, the dimmer state frame is hidden in all themes except those that style it, the Tablet battery ring and the Cluster button are better announced by screen readers, the status colours are CSS variables (--status-on and others) and the ring animation respects reduced motion.

v4.2150 (22-12-2026)
----------------------

* **Code**

Dependencies: update @babel/core, @playwright/test, @types/node, eslint and prettier (dev dependencies, minor and patch updates).

v4.2149 (21-12-2026)
----------------------

* **Enhancements**

Cluster widget: the On/Off text in the row buttons is shown in capitals.

v4.2148 (21-12-2026)
----------------------

* **Enhancements**

Modern Dark theme: fix the dimmer slider that was not visible (it was positioned against the text column instead of the block) and show the state frame below the name, right aligned.

v4.2147 (21-12-2026)
----------------------

* **Enhancements**

Modern Dark theme: the slider of a dimmer is fixed to the bottom of the block over the full width, with a smaller handle, so it stays visible in a low block.

v4.2146 (21-12-2026)
----------------------

* **Enhancements**

Modern Dark theme: the state of a switch or dimmer is shown as framed text (Aan green, Uit grey). A dimmer shows its level in the frame and has its slider at the bottom of the block, under the state.

v4.2145 (21-12-2026)
----------------------

* **Enhancements**

Husqvarna widget: the buttons stand at the bottom of the tile and the spare height is shared around the information row, so there is no empty space below the buttons.

v4.2144 (21-12-2026)
----------------------

* **Enhancements**

Parcel Tracker widget: the carrier and the status are shown in a rounded frame, like the date, with the carrier frame in a muted colour and the status frame in the colour of the status.

v4.2143 (21-12-2026)
----------------------

* **Enhancements**

Fully Kiosk (Tablet) widget: the extra options now stand directly under the charger state, beside the battery ring, in the order of the options that are switched on, and wrap when the line is full.

v4.2142 (21-12-2026)
----------------------

* **Enhancements**

Selector Switch (Compact option, Modern Dark theme): the level buttons share the full width of the block and show the name of the level next to the icon when the block is wide enough.

v4.2139 (21-12-2026)
----------------------

* **Enhancements**

Cluster widget (temperature mode): the temperature is shown in a coloured frame next to the name, without the bar, with a thin line between the rows.

v4.2138 (21-12-2026)
----------------------

* **Enhancements**

Cluster widget: the On/Off buttons keep their larger size, but there is less space between the rows, so the rows fit in the tile without a scrollbar.

v4.2137 (21-12-2026)
----------------------

* **Enhancements**

Cluster widget: the On/Off buttons are wider and taller.

v4.2136 (21-12-2026)
----------------------

* **Enhancements**

Cluster widget: the switch of each row is shown as framed text (On/Off, green when on) like the Toon and Tablet tiles, with a little more room between the rows.

v4.2134 (21-12-2026)
----------------------

* **Enhancements**

Fully Kiosk (Tablet) widget: the next switch text is shortened to from xx % and until xx % (vanaf / tot in Dutch). The Battery caption is removed so the rest of the tile moves up.

v4.2133 (21-12-2026)
----------------------

* **Enhancements**

Fully Kiosk (Tablet) widget: the next switch percentage now stands on one line right next to the charger state, and the battery ring is a bit smaller so the tile gets lower.

v4.2132 (21-12-2026)
----------------------

* **Enhancements**

Fully Kiosk (Tablet) widget: the battery is shown as a ring with the caption, the percentage at which the charger is switched next and the charger state beside it; the extra options you switch on are framed texts in an even grid below it, and the brightness is a green bar like the battery bar; they make the tile grow.

v4.2131 (21-12-2026)
----------------------

* **Enhancements**

Toon/Thermostat widget: the tile icon is shown active by default and is no longer dimmed when the thermostat is idle (setting toondim: true brings the dimming back).

v4.2130 (21-12-2026)
----------------------

* **Enhancements**

Toon/Thermostat widget: the program text (for example No program scheduled) is shown in a rounded frame like the buttons.

v4.2129 (21-12-2026)
----------------------

* **Enhancements**

Toon/Thermostat widget: the floor temperature icon is aligned to the right edge of its cell, with the value and the text to the left of it.

v4.2128 (21-12-2026)
----------------------

* **Enhancements**

Toon/Thermostat widget: the information values (floor temperature, status, ...) now sit next to each other as blocks with a large value and the caption below it, and the setpoint row has large rounded - and + buttons around the setpoint.

v4.2127 (21-12-2026)
----------------------

* **Enhancements**

Mower widget: new layout with the state on top, an information row with location and battery (battery icon with percentage) and larger rounded buttons with an icon; the state shows a colored dot.

v4.2126 (17-12-2026)
----------------------

* **Enhancements**

Weather Info card: the text keeps its normal size on one row; texts that are too long for the tile are cut off with an ellipsis.

v4.2125 (17-12-2026)
----------------------

* **Enhancements**

Weather Info card: the content stays on one row and shrinks with the width of the tile, so everything stays visible.

v4.2124 (17-12-2026)
----------------------

* **Enhancements**

Weather Info card: the whole content of the tile is now centered horizontally.

v4.2123 (17-12-2026)
----------------------

* **Enhancements**

Weather Info card: the rain forecast sits right next to the description and the wind, with the bars on the first line and the status text on the second line, level with the wind; when it stays dry only the droplet and the status text are shown there.

v4.2122 (13-12-2026)
----------------------

* **Enhancements**

Weather Info: when no rain is expected the card shows only the droplet and the status text, without the timeline.

v4.2121 (13-12-2026)
----------------------

* **Enhancements**

Parcel Tracker: new column layout, one line per parcel with the icon, sender, carrier, status, time and date each in its own column, so any number of parcels stays in line and compact. The carrier and the status have their own color settings. On a narrow tile the status column is left out.

v4.2120 (13-12-2026)
----------------------

* **Enhancements**

Weather Info: new default card layout with the temperature and icon on the left and the rain forecast of the next two hours as small bars on the right, or a droplet and the status text when it stays dry. The previous one-row text is kept as layout Classic (setting Layout, wilayout).

v4.2119 (13-12-2026)
----------------------

* **Code**

Dependencies: updated chart.js to 4.6.3, sass to 1.109.0, webpack-cli to 7.3.3 and prettier to 3.10.2.

v4.2118 (11-12-2026)
----------------------

* **Code**

Tooling: nginx sends X-Content-Type-Options nosniff, the calendar bridge has its own time limit, the debug parameter of the garbage bridge works again, and CI runs PHPStan as an informational job.

v4.2117 (11-12-2026)
----------------------

* **Fixes**

PHP bridges: a remote server that sends its answer very slowly can no longer hold a PHP worker for longer than 30 seconds in total.

v4.2116 (11-12-2026)
----------------------

* **Fixes**

Small fixes: blinds update their icon, a failed switch shows the real state again, the screen list no longer contains the maxwidth/maxheight numbers, the dial touch handler is removed after the first touch, the Mower and Toon widgets stop their timer and do not pile up requests, the Map, Stream player, Frame and Weather widgets escape or encode external values, the HTML widget shows an error for a missing file, and b64_to_utf8 and speak no longer throw.

v4.2115 (11-12-2026)
----------------------

* **Code**

Tooling: the Claude workflow only starts for the owner, members and collaborators; the CI checks dist/ for new files and has job timeouts; the session-start hook no longer writes a Co-Authored-By rule and matches AGENTS.md; update.sh and updatebeta.sh keep CONFIG.js valid when it has no trailing newline, and update.sh pulls with --ff-only; the Docker image has a health check, stops when PHP-FPM or nginx stops and builds the timezone file safely; Makefile and package.json cleanups.

v4.2114 (11-12-2026)
----------------------

* **Fixes**

PHP back end: the updater takes a lock, reads git output without deadlocks and stops after 5 minutes; the session lock is released after the CSRF check; stale cache data is only used for the same tag and, for RWS, Buienradar and others, for a limited time; cache folders are pruned; cache refreshes are serialised; XMLTV uses smaller limits and a unique temporary file; request bodies are limited to 2 MB; the Husqvarna cache key depends on the secret; non-scalar CSS values are refused.

v4.2113 (11-12-2026)
----------------------

* **Fixes**

Bug fixes: a failed Domoticz request no longer rejects the requests waiting behind it; Spotify no longer redirects to the login page on rate limits or network errors and handles missing playback data; calendar all-day offsets no longer shift later events; the graph widgets destroy their old Chart and handle an empty log; garbage: unknown provider and Google Calendar errors are handled and address parameters are URL-encoded; camera refresh has a minimum and pauses on hidden tabs; the log widget polls every 15 s and handles an empty log; thermostat buttons send one request after the last click; popup auto-close hides the popup properly; failed script loads can be retried; special blocks that are removed during their init no longer throw; the top bar can be shown again by tapping the top edge; device rules stop polling every 250 ms; Fully Kiosk charger switching reports errors.

v4.2112 (11-12-2026)
----------------------

* **Fixes**

Security: URL parameters can no longer change the Domoticz address, credentials or PHP path, and the theme and background parameters are validated and escaped; Domoticz error messages escape their dynamic parts; the settings writer rejects non-finite numbers and non-string values; IPv4-mapped IPv6, NAT64 and carrier-grade NAT addresses are treated as non-public in the PHP bridges; the Public transport (drgl) and Cluster widgets no longer insert unescaped external text; the News widget no longer leaks a ticker timer on every refresh.

v4.2111 (06-12-2026)
----------------------

* **Code**

Dependencies: updated cross-spawn, terser, minimatch, hammerjs, swiper, eslint, globals, Babel and Playwright to their latest patch/minor versions.

v4.2110 (06-12-2026)
----------------------

* **Enhancements**

Mower widget: the battery bar is now on the battery line, between the caption and the percentage.

v4.2109 (06-12-2026)
----------------------

* **Enhancements**

Mower widget: the battery bar now sits between the state text and the location/battery lines, and the buttons are moved up a little.

v4.2108 (06-12-2026)
----------------------

* **Enhancements**

Toon widget: the setpoint and the - and + buttons are 5px smaller.

v4.2107 (06-12-2026)
----------------------

* **Enhancements**

Toon widget: the tile icon is active while the thermostat (status device) is on and dimmed when it is off.

v4.2106 (06-12-2026)
----------------------

* **Fixes**

Toon widget: the icons in front of the info rows have the size of the text instead of the 30px of the general icon rule.

v4.2105 (06-12-2026)
----------------------

* **Enhancements**

Toon widget: a selector for the mode shows all its levels (also the off level when the switch does not hide it), and the tile image or icon can follow the status device with imageOn and imageOff (or iconOn and iconOff).

v4.2104 (06-12-2026)
----------------------

* **Enhancements**

Toon widget: a new tile gets the small blue thermostat image as its icon (like the Tablet and Temperature widgets), and the tile no longer shows a scrollbar.

v4.2103 (06-12-2026)
----------------------

* **Enhancements**

Toon widget: the rows with extra information (humidity, floor temperature, status, boiler and so on) have a small blue icon in front of the caption.

v4.2102 (06-12-2026)
----------------------

* **Enhancements**

Toon widget, type Thermostat: the setpoint can be a selector switch with temperatures as levels, and a status device and a selector switch (for example the mode) can be shown.

v4.2101 (06-12-2026)
----------------------

* **Enhancements**

Toon widget: the thermostat, pellet stove and Heatit tiles use the same layout as the Toon tile (temperature next to the icon, large setpoint).

v4.2100 (06-12-2026)
----------------------

* **Enhancements**

Toon widget: the new type Heatit Z-TRM3 shows a Heatit floor thermostat with the room temperature, setpoint, floor temperature, climate mode, heating state and power usage.

v4.2099 (06-12-2026)
----------------------

* **Enhancements**

Toon widget: choose the type with push buttons (Toon, Thermostat or Pellet stove). A thermostat uses chosen temperature, setpoint, humidity, boiler and modulation devices, with the temperature centered and larger; the new pellet stove tile has a power button, status, power level and exhaust and pellet info.

v4.2098 (05-12-2026)
----------------------

* **Enhancements**

Toon/Thermostat widget: optional boiler mode and modulation devices (idx) in the widget settings, next to the temperature, setpoint and humidity devices.

v4.2097 (05-12-2026)
----------------------

* **Enhancements**

The Toon widget is now called Thermostat in the Widgets menu (it also works for any thermometer, setpoint and humidity device).

v4.2096 (05-12-2026)
----------------------

* **Enhancements**

Toon widget: optional temperature, setpoint and humidity devices (idx) in the Toon settings, so the tile works as a general thermostat tile for any thermometer, setpoint and humidity device. The humidity is shown in the tile, also from a Temp + Humidity device.

v4.2095 (30-11-2026)
----------------------

* **Fixes**

Fix: the color preview swatch of RGB lamp tiles is visible again. Its styling was removed together with plugins.css in 4.2084, so the swatch had no size and showed no color.

v4.2094 (29-11-2026)
----------------------

* **Enhancements**

Lyrion (LMS) favorites selector: the pulldown selects the station that is playing, also when it was started outside Dashticz (text of the sibling Track device, or nowplayingidx). A station that is not in the list is shown by name.

v4.2093 (29-11-2026)
----------------------

* **Enhancements**

Lyrion (LMS) selector tiles: the control tile shows the playing station, artist and title (sibling Track device, or set nowplayingidx; optional album cover via nowplayingcover), and a selector dropdown shows a placeholder instead of the first level while its hidden off level is active.

v4.2092 (29-11-2026)
----------------------

* **Dependencies**

Updated @types/node to 26.6.11 (development dependency).

v4.2091 (29-11-2026)
----------------------

* **Language**

Added the missing German translations (1323 texts for the editors, widgets and settings). The remaining 23 option lists of the Device Editor still fall back to English.

v4.2090 (29-11-2026)
----------------------

* **Dependencies**

Updated chartjs-plugin-zoom to 3.0.2. Zooming and reset in graphs work as before.

v4.2089 (29-11-2026)
----------------------

* **Changed**

- The PostNL widget is now called Parcel Tracker, like the Domoticz plugin domoticz_parcels: it shows your PostNL, DHL and DPD parcels. The block type ``postnl`` and all settings keep working unchanged; ``parcels`` also works as a block type. The setting popup is now Settings -> Widgets -> Parcel Tracker.

v4.2088 (29-11-2026)
----------------------

* **Code**

- Updated chart.js (4.6.2), hammerjs (2.0.9), @babel/core, @types/node, sass-loader and webpack (5.113) to their latest minor and patch versions, with a rebuilt dist/bundle.

v4.2087 (29-11-2026)
----------------------

* **Code**

- ESLint: no-undef and no-constant-binary-expression are errors now instead of warnings. Every file lists the globals it uses in its /* global */ comment, so a typo in a variable name fails the lint check.

v4.2086 (29-11-2026)
----------------------

* **Code**

- GitHub Actions: the unit tests and build now run on Node.js 22 and 24 only. Node.js 20 is end of life and package.json already requires 22.18 or newer.

v4.2085 (29-11-2026)
----------------------

* **Fixes**

- Coin widget and Spotify widget: drawing the block again (for example after a screen change) no longer adds another refresh loop; the loop also stops when the block is gone.

v4.2084 (29-11-2026)
----------------------

* **Code**

- Removed the unused functions initMap, getMediaPlayer, addBlockClickFrame, createModalIframe and removeLoading, the never loaded components/template.js, blocks of commented-out code, the empty css/plugins.css (Morris and Spectrum styles) and the unused image img/moon/moon.0.png.
- Removed the Flash color and opacity (blink_color) entry from Settings -> Screen: nothing read it.
- Removed 28 translation keys that no code uses from all language files.

v4.2083 (29-11-2026)
----------------------

* **Fixes**

- Spotify widget: artist, track, album, playlist and device names from Spotify are escaped before they are shown.
- Graph: a rain sensor with a group-by and no explicit aggregate is summed instead of averaged (a misplaced bracket only handled counter sensors).
- Weather widget: the daily rain total is a local variable instead of a global.
- Log: Debug.log no longer throws on circular objects; a leftover console.log in the security panel is removed.

v4.2082 (28-11-2026)
----------------------

* **Fixes**

- Husqvarna widget: the pressed button now really stays lit for 10 seconds (it went out again after a moment).

v4.2081 (28-11-2026)
----------------------

* **Enhancements**

- Husqvarna widget: a button that was pressed lights up in the theme's active (blue) button color for 10 seconds, so that you can see the press was received.

v4.2080 (28-11-2026)
----------------------

* **Fixes**

- Car status widget: *Not home* only shows when a home device is set and has reported. Without one, or before the devices have loaded, the tile no longer says the car is away.

v4.2079 (28-11-2026)
----------------------

* **Fixes**

- Car status widget: every update of a device logged four errors ``Cannot read properties of undefined (reading 'mileage')`` (and ``charging``, ``chargetime``, ``battery``) and the tile was not drawn again. The list of status names for the log was declared after the ``return`` of the widget and so never set.

v4.2078 (28-11-2026)
----------------------

* **Enhancements**

- The debug window that opened when you clicked on the Dashticz logo is removed, with its memory graph, config and block tabs, the ``heartbeat`` setting and ``tpl/debug.tpl``. Use Settings -> Log instead: that log is stored on the server and has a level (``logLevel``), a filter, download and clear.

v4.2077 (28-11-2026)
----------------------

* **Enhancements**

- Car status widget: a stronger glow in the battery bar while charging (a brighter sweep and a pulsing light around the bar).

v4.2076 (28-11-2026)
----------------------

* **Enhancements**

- Car status widget: the charging lightning bolt is bigger and yellow, and runs through the whole battery icon.

v4.2075 (28-11-2026)
----------------------

* **Enhancements**

- Car status: a change of the status of the doors, windows, charging, driving or home is written to the Dashticz log as a warning, for example ``[Car status] Doors: closed -> open``. Set the log level to ``warning`` or higher in Settings -> Log.

v4.2074 (28-11-2026)
----------------------

* **Enhancements**

- Car status widget: a lightning bolt in the battery icon while the car is charging.

v4.2073 (28-11-2026)
----------------------

* **Enhancements**

- Slide button: Device Config now has a *Text* section to set the title size (px) and the horizontal alignment of the button title (``fontsize_title`` and ``textalign``).

v4.2072 (28-11-2026)
----------------------

* **Enhancements**

- Log level ``warning``. Notifications of widgets that are not an error (a message of a HomeConnect appliance, doors or windows open of Car status, the yellow message bar) are now logged as warnings, in orange, instead of errors. Widgets that do not work stay errors. The log levels are ``off``, ``error`` (default), ``warning``, ``action`` and ``debug``; the viewer in Settings -> Log has a filter for warnings.

v4.2071 (28-11-2026)
----------------------

* **Enhancements**

- Car status widget: the white to green gradient of the battery bar changes more gradually.

v4.2070 (28-11-2026)
----------------------

* **Fixes**

- Car status widget: *Charging until* also shows when the charging device is a text device (``Charging``, ``Laden``, ``Yes``), when the charge time device holds a duration (``1:30``, ``1h 30m``, ``90 min``) instead of plain minutes, and when only a charge time device is set.

v4.2069 (27-11-2026)
----------------------

* **Enhancements**

- Log system. Dashticz now writes errors (JavaScript errors, failed requests, PHP bridge errors) and, optionally, actions (switching devices, saving settings) to ``custom/logs/dashticz.log``. The log rotates at 1 MB. Passwords, tokens and keys are masked before they are stored. Open Settings -> Log to choose the level (``logLevel``: ``off``, ``error`` (default), ``action`` or ``debug``), and to view, download or clear the log.

* **Code**

- New endpoint ``js/log.php`` (same-origin and CSRF protected, size and rate limited) and helpers in ``vendor/dashticz/log.php``. ``docker/default.conf`` blocks ``/custom/logs/``.

v4.2068 (27-11-2026)
----------------------

* The Lyrion Music Server, Toon, Fully Kiosk and HP iLO bridges only connect to hosts on the local network. See Tips and tricks for the opt-out.
* HP iLO: the storage section stops in time on a slow iLO and reports what it read.
* HomeConnect: reading another Domoticz has a timeout, no overlapping requests and a clear message for an https dashboard with an http address.

v4.2067 (26-11-2026)
----------------------

* **Enhancements**

- Read-only mode for a server that is reachable by others: with the environment variable ``DASHTICZ_READ_ONLY`` (or an empty file ``custom/.readonly``) every request that writes configuration, layout, settings, stylesheets, rules or configurations, and the updater, is refused with a 403. ``DASHTICZ_DISABLE_UPDATE`` (or ``custom/.noupdate``) switches off only the update button. The switch is set on the server, so it cannot be changed from the dashboard. Nothing changes when neither is set. See Tips and Tricks.

* **Code**

- ``dashticz_require_csrf()`` calls the new ``dashticz_require_writable()``; ``js/update.php`` calls ``dashticz_require_update_allowed()``. Tests in ``tests/savecustomcss-php.test.js``.

v4.2066 (26-11-2026)
----------------------

* **Fixes**

- OpenWeatherMap widget: every refresh replaces the entry of the widget instead of adding one, so the widgets are not drawn again and again. City, country, key and language are URL encoded, and a city that cannot be found gives a message in the tile.
- Mower and Toon widgets (Dashticz as source): with a refresh setting on the block they no longer start a second timer and a second request at the start.
- Weather widget: error texts of the weather service are escaped before they are shown.
- Camera widget: removing one camera block no longer stops the refresh and the carousel of the other camera blocks.
- News widget reads the publication date as text. Car status widget: no extra load handlers on the logo when the tile is drawn again before the image has loaded.

* **Code**

- Test for these widget changes in ``tests/source.test.js``.

v4.2065 (26-11-2026)
----------------------

* **Fixes**

- PostNL, DHL, DPD and HP iLO bridges: after a failed refresh (for example a rejected password) the same login is not tried again for 5 minutes, so several dashboards cannot get an account blocked. The last good list is shown meanwhile.
- Husqvarna: a mower status older than an hour is no longer shown as if it were current, a token that the API rejects is removed and requested again once, and the token file is private (mode 0600). F1 feed: a failed download is not repeated for 5 minutes.
- HP iLO: the cache is keyed with the password too, and a path in an answer of the iLO that does not start with a slash is refused.
- PostNL: parcels with the same expected time keep a fixed order on PHP 7.4.
- xmltv: a GZip or ZIP file may be 100 MB when unpacked, no more; the answer gets the same protective headers as cors.php.
- Lyrion Music Server: cover art larger than 8 MB is refused. Garbage bridge: providers get 15 and 60 seconds instead of no time limit, and a missing parameter no longer gives a PHP warning.
- A very large widget settings section can no longer make a save drop the settings that are already in it.

* **Code**

- ``dashticz_cached_json()`` remembers a failure also when there is old data, with an optional maximum age and file mode; new helpers ``dashticz_stable_sort()``, ``dashticz_cache_failure_recent()`` and ``dashticz_cache_note_failure()``; ``dashticz_http_request()`` has a ``maxBytes`` option. New tests in ``tests/php-security.test.js``.

v4.2064 (26-11-2026)
----------------------

* **Fixes**

- The URL parameters ``folder``, ``cfg``, ``cfg2`` and ``css`` decide which script or stylesheet is loaded and evaluated. They only accept a plain folder or file name now, so a link such as ``?folder=//other-site`` can no longer run code from another host.
- The editors (``js/configwriter.php``) only write ``CONFIG<name>.js`` files, the same pattern as ``js/configs.php``. ``custom.js`` and the ``CONFIG_DEFAULT.js`` template can no longer be overwritten by a save request.
- Theme colours and fonts of the Settings page are saved in the stylesheet of the active configuration (``custom2.css`` for ``CONFIG2.js``) instead of always in ``custom.css``. A new stylesheet starts as a copy of ``custom.css``. Values with ``url(...)`` are refused.

* **Code**

- New test ``tests/savecustomcss-php.test.js``; the URL parameter test in ``tests/source.test.js`` covers the new rules.

v4.2063 (24-11-2026)
----------------------

* **Enhancements**

- PostNL widget: DPD packages are shown too. Fill in your myDPD account (the same account as the myDPD app, DPD Netherlands) in Settings -> Widgets -> PostNL. Incoming parcels and parcels you sent appear in the same list, with the carrier after the sender when more than one account is set, for example ``Coolblue (DPD)``. UPS is not supported, because UPS has no consumer account feed that can be read without a browser login.

* **Code**

- New bridge ``vendor/dashticz/dpd/index.php`` (helpers in ``dpd.php``), with a test for its mapping of DPD parcels.

v4.2062 (23-11-2026)
----------------------

* **Fixes**

- PostNL widget: the DHL list keeps a fixed order for parcels with the same expected time, also on PHP 7.4.

v4.2061 (23-11-2026)
----------------------

* **Enhancements**

- PostNL widget: 3px less space between the lines (7px instead of 10px), set in ``js/components/postnl.css``.

v4.2060 (23-11-2026)
----------------------

* **Fixes**

- PostNL widget: the icons stand in one straight vertical line, also when the lines have a different length, and are centred vertically next to their text. The list stays centred in the tile. The styling is in the widget's own ``js/components/postnl.css``, so ``css/creative.css`` is unchanged.

v4.2059 (23-11-2026)
----------------------

* **Enhancements**

- PostNL widget: DHL packages are shown too. Fill in your My DHL account (my.dhlecommerce.nl, DHL eCommerce NL / DHL Parcel) in Settings -> Widgets -> PostNL. Incoming parcels, returns you send back and parcels you sent appear in the same list. With both a PostNL and a DHL account, each line names its carrier after the sender, for example ``Coolblue (DHL)``. DHL Express is not part of that account and is not shown.
- PostNL widget: two new statuses for DHL parcels, "Ready for pickup" (waiting at a DHL ServicePoint or locker) and "Delayed" (DHL reports a problem).
- PostNL widget: when one carrier cannot be reached, the packages of the other one are still shown, with the error below them.

* **Code**

- New bridge ``vendor/dashticz/dhl/index.php`` (helpers in ``dhl.php``), with a test for its mapping of DHL parcels. The sender name in the widget is now HTML-escaped.

v4.2058 (22-11-2026)
----------------------

* **Fixes**

- The color picker button of RGB lamps shows the color of the lamp again. A wrongly quoted color value made the browser ignore it, so the transparency checkerboard was visible instead.

v4.2057 (22-11-2026)
----------------------

* **Fixes**

- External stylesheets, such as the Google Fonts Montserrat font of the Hayman clock, no longer get a ``?v=`` version parameter appended to their URL. That produced an invalid URL (``css2?family=Montserrat?v=211``) and Chrome reported 'Response was blocked by CORB'. Local stylesheets that already have a query string now get ``&v=`` instead.

v4.2056 (22-11-2026)
----------------------

* **Fixes**

- The news block works again. jQuery 4 no longer has the sort function on jQuery objects, which caused the error "$(...).find(...).sort is not a function" (upstream issue 1404).

v4.2055 (22-11-2026)
----------------------

* **Code**

- Unused code is removed: a few unused PHP helper functions (legacy column chunking in the config writer and widget saver, and unused helpers in the garbage script) and one unused JavaScript variable. No change in behaviour.

v4.2054 (22-11-2026)
----------------------

* **Code**

- jQuery UI and jquery-ui-touch-punch are removed: the sliders and the sortable lists no longer use them. The bundle is about 255 KB smaller and the unused jQuery UI icons and styles are gone (the slider keeps the few styles it needs in src/slider.css).
- If your own custom.js uses jQuery UI widgets (for example $.fn.slider or $.fn.sortable), it has to load its own copy of jQuery UI from now on.

v4.2053 (22-11-2026)
----------------------

* **Code**

- The dimmer and blinds sliders are now built in Dashticz itself (pointer events and keyboard, with the same markup and styling as before) instead of with jQuery UI. They work with mouse and touch. jQuery UI is removed in a following version.

v4.2052 (22-11-2026)
----------------------

* **Code**

- Device Editor: the lists you can reorder by dragging (the devices of a cluster and the parts of the Weather Info text) no longer use jQuery UI, but native pointer events. The behaviour is the same, for mouse and touch.

v4.2051 (22-11-2026)
----------------------

* **Fixes**

- Form controls without an ``id`` or ``name`` attribute are fixed. The Device Editor and the quick-add popups now give every field a name, and so do the Spotify device list, the Fully Kiosk brightness slider, the cluster switches, the selector switch dropdown and the graph definition. Chrome no longer reports "A form field element should have an id or name attribute". Behaviour is unchanged.

v4.2050 (22-11-2026)
----------------------

* **Code**

- The garbage bridge now uses the shared curl helper (``dashticz_http_request()`` in ``vendor/dashticz/security.php``) for its curl requests. Behaviour is unchanged.

v4.2049 (22-11-2026)
----------------------

* **Code**

- The Lyrion Music Server and PostNL bridges now use the shared curl helper (``dashticz_http_request()`` in ``vendor/dashticz/security.php``) instead of their own curl code. Behaviour is unchanged.

v4.2048 (22-11-2026)
----------------------

* **Code**

- The Fully Kiosk, HP iLO, Toon and Husqvarna bridges now share one curl helper (``dashticz_http_request()`` in ``vendor/dashticz/security.php``) instead of four copies of the curl code. Behaviour is unchanged.

v4.2047 (22-11-2026)
----------------------

* **Settings**

- The RGB colorpicker option no longer mentions an old and a new style: value 1 has shown the same picker as 2 for a long time. The option is now described as 0 off, 1 or 2 on. Other languages show the English text until translated.

v4.2046 (22-11-2026)
----------------------

* **Fixes**

- ``tools/install-dashticz-write-access.sh`` made only ``custom/CONFIG.js`` and ``custom/custom.css`` writable for the web-server user. It now also prepares every extra configuration (``CONFIG2.js``, ``CONFIG<name>.js``) and the stylesheets that belong to them (``custom2.css``), so the editors and Device Rules can save in all configurations (#1401).

v4.2045 (22-11-2026)
----------------------

* **Code**

- Cleanup: removed unused files (about 17 MB), such as unused documentation images, the vendored ``sphinx_rtd_theme`` copy (Read the Docs installs it from ``docs/requirements.txt``), the legacy Audiowide ``.eot``/``.svg`` fonts and ``css/sortable.css``.

* **Changes**

- The Slovenian language file is renamed from ``sl_SL.json`` to ``sl_SI.json`` (the correct locale code). An existing ``language: 'sl_SL'`` setting keeps working.

v4.2044 (22-11-2026)
----------------------

* **Code**

- Cleanup: ``jquery-migrate`` is removed. The jQuery 3 helpers ``$.trim``, ``$.now`` and ``$.isArray`` that jQuery 4 no longer has are replaced by native code.
- Cleanup: removed the unused ``js/calendar.js`` and the commented-out Google Analytics code.
- Without PHP and without ``config['default_cors_url']`` Dashticz no longer falls back to the public cors-anywhere proxy (it no longer accepts requests); it writes an error to the browser console instead.

* **Changes**

- The ``.aac`` versions of the sounds in the ``sounds`` folder are removed. Use the ``.mp3`` or ``.ogg`` file in ``playsound`` instead, for example ``'sounds/doorbell.mp3'``.

v4.2043 (22-11-2026)
----------------------

* **Bug fixes**

- Security: the remaining CodeQL alerts are fixed. The description of a news item is converted to plain text without parsing it as HTML, and the values in the Device Editor add row and in the colour field of the Widget Config are escaped.

v4.2042 (22-11-2026)
----------------------

* **Code**

- Cleanup: removed the unused ``js/sortable.js``, the unused functions ``resumepauseNZBget``, ``hexToHsb``, ``hexToRgb``, ``rgbToHsb`` and ``formatThousand``, the unused ``tpl/debugstatus.tpl`` and the leftover Weather Underground texts from the language files.

v4.2041 (22-11-2026)
----------------------

* **Bug fixes**

- Configurations: the trash can icon of the delete button is shown at the right size, and the texts of the buttons in the list are centred vertically.

v4.2040 (22-11-2026)
----------------------

* **Enhancements**

- Device Editor: the Width and Title labels are shown once in a heading above the list, not under every row.
- Configurations: the delete button is a white trash can in a red circle.

v4.2039 (22-11-2026)
----------------------

* **Bug fixes**

- Security: the CodeQL code scanning alerts are fixed. Debug messages, the sortable widget title and the startup error message are escaped before they are shown, attribute selectors escape backslashes, and the HTML filters of the garbage and block templates are stricter.

* **Code**

- CI: the CodeQL scan no longer analyses the test files.

v4.2038 (22-11-2026)
----------------------

* **Enhancements**

- Version numbers now have the form ``4.xxxx`` (for example ``4.2038``); the number goes up by one with every change.
- Language files: unused and misplaced keys removed, missing ``en_US`` keys added.

* **Code**

- CI: CodeQL analysis for JavaScript, and a check that validates the language files (invalid JSON, duplicate keys) and reports missing translations as a warning.

v4.20.37 (21-11-2026)
----------------------

* **Enhancements**

- Configurations: a new *Configurations* category in the settings menu lists the extra configuration files (``CONFIG2.js``, ...), opens one, copies its link and creates a new one (empty, or a copy of an existing configuration, optionally with its stylesheet). The active extra configuration is shown next to the logo in the top bar.

* **Code**

- New ``js/configs.php`` endpoint (list and create) with tests.
- Documentation: the ``cfg`` example is ``CONFIG2.js``; file names with a dot are not accepted by the editors.

v4.20.36 (17-11-2026)
----------------------

* **Fixes**

- Topbar: the app title and version number are no longer cut off on a tablet (the clock now shrinks before the logo).

v4.20.35 (14-11-2026)
----------------------

* **Code**

- Dependencies: bootstrap 5.3.9, @babel/core 8.1.2, prettier 3.10.0 and sass 1.108.2.

v4.20.34 (08-11-2026)
----------------------

* **Enhancements**

- The Coronavirus block (``type: 'corona'``) is removed. Its data source
  stopped long ago. Remove such a block from your CONFIG.js.

* **Code**

- Graphs: the formulas of custom data and ``customHeader`` are no longer run
  with ``eval``. A formula sees only ``d`` (custom data), ``device`` and
  ``devices`` (customHeader), as described in the graph documentation, and
  not the internal variables of the graph code.
- Unused functions and variables and leftover debug logging are removed.
  Error messages in the browser console are logged as errors or warnings.
- ESLint no longer warns about the shared globals of the js/ files.
- The Scrutinizer configuration is removed.
- Separator: the title size and the horizontal alignment can be set in Device Config (#1379).
- Camera, iFrame and Timegraph: the height can be changed afterwards in Device Config (#1379).

v4.20.33 (08-11-2026)
----------------------

* **Code**

- Scrutinizer: the build downloads PHPUnit before it runs the PHP tests, so
  it no longer fails with ``phpunit: command not found``.

v4.20.32 (08-11-2026)
----------------------

* **Code**

- CI: ESLint checks the JavaScript (``npm run lint``) next to the Prettier
  format check. Rules that still have findings in the existing code warn
  instead of failing.
- CI: PHPUnit tests (``tests/php``) for the helpers in
  ``vendor/dashticz/security.php`` and a PHP syntax check run on every
  supported PHP version.
- CI: Claude Code reviews pull requests and answers ``@claude`` mentions in
  issues and pull requests (needs a repository secret).
- A Scrutinizer configuration (``.scrutinizer.yml``) for the PHP and
  JavaScript quality analysis.

v4.20.31 (08-11-2026)
----------------------

* **Fixes**

- Installer: when the web-server user cannot enter a parent folder of the
  Dashticz folder (Debian Trixie and Raspberry Pi OS make home folders such
  as /home/pi private), the write-access step now names that folder and the
  command that fixes it, instead of only reporting Permission denied on
  custom/.

v4.20.30 (08-11-2026)
----------------------

* **Code**

- Tests: the Weather Info drag test measures the list once the popup has
  stopped moving and tries the drag again when it did not land, so it no
  longer fails in WebKit.

v4.20.29 (08-11-2026)
----------------------

* **Fixes**

- Home Connect widget: each open message shows once. The Status text no
  longer repeats the first message, and the per-message devices are not added
  again next to Notifications.
- Home Connect widget: the open messages of an appliance that is switched
  off, such as a coffee machine in stand-by with a full drip tray, stay
  visible.

v4.20.28 (07-11-2026)
----------------------

* **Code**

- Updated dependencies: sass 1.108.1 and @playwright/test 1.65.0.

v4.20.27 (07-11-2026)
----------------------

* **Code**

- Updated dependencies: swiper 14.4.0, @babel/core 8.1.0, sass 1.107.1 and webpack-cli 7.3.1.

v4.20.26 (04-11-2026)
----------------------

* **Enhancements**

- Car status widget: a little more space between the image and the battery
  icon and progress bar.

v4.20.25 (03-11-2026)
----------------------

* **Enhancements**

- **Car status** widget: the text below the line starts at the same left
  position as the battery and the progress bar.

v4.20.24 (03-11-2026)
----------------------

* **Enhancements**

- **Car status** widget: the line below the battery bar is always shown, also
  when there is nothing below it.

v4.20.23 (03-11-2026)
----------------------

* **Enhancements**

- **Car status** widget: the values of *Charging until*, *Doors* and *Windows*
  are right-aligned, with the label at the left.
- **Car status** widget: while charging, a soft glow travels through the battery
  bar from left to right.

v4.20.22 (03-11-2026)
----------------------

* **Enhancements**

- New **Car status** widget (Widgets -> Car status): shows a BMW, MINI or other
  car in its own tile, read from Domoticz devices. The battery level is a
  progress bar like the one of the Mower widget (below 15% blinking red, below
  30% red, below 50% orange, from 50% the green bar), with the percentage at
  its start and the mileage at its end; without a title the battery is shown
  next to the icon. Below a line the tile shows *On the road* or *Not home*
  (nothing at home), then *Charging until* the time it is charged and *Doors*
  and *Windows* when one is open. The optional *Test view* always shows those
  rows. See :ref:`carstatus`.

v4.20.21 (03-11-2026)
----------------------

* **Fixes**

- Graphs: newer Domoticz versions add a timestamp field ("ts") to the graph
  data of devices such as Custom Sensors. It was drawn as an extra data series
  with values around 1.8e12, which made the Y-axis unreadable. This field is
  now ignored (#1371).

v4.20.20 (01-11-2026)
----------------------

* **Enhancements**

- Toon and Mower widgets: new setting "Data source". Domoticz (automatic) is
  the default and works as before. With Dashticz (direct connection) the widget
  asks the device itself and Domoticz is not needed: the Toon through its local
  API (settings: IP address, port, refresh interval), and the Husqvarna mower
  through the Automower Connect API (settings: client ID, client secret, mower
  name, refresh interval, mowing time of Start). The Husqvarna answer is cached
  on the server, so several dashboards share the API quota.

v4.20.19 (01-11-2026)
----------------------

* **Enhancements**

- New Widgets card "Toon": temperature, thermostat setpoint (with - and +),
  boiler pressure, state and modulation, scenes and summer mode of a Toon. The
  Toon devices are found in Domoticz automatically.
- New Widgets card "Mower": a Husqvarna mower with state, location, battery
  level, a mowing on/off switch and the buttons Start and Park. The Husqvarna
  devices are found in Domoticz automatically.

v4.20.18 (01-11-2026)
----------------------

* **Enhancements**

- Car info: the range on the bonnet no longer has an icon.

v4.20.17 (01-11-2026)
----------------------

* **Enhancements**

- New Widgets card "Car info": one tile per car, add a tile for every car you
  have. Choose the Domoticz devices for the four tyre pressures, battery level,
  range, charging, doors, windows and lock. The values are drawn on a picture of
  the car seen from above (front to the left): tyre pressures at the wheels,
  battery and range on the bonnet, doors and windows on the roof, charging and
  lock at the rear. You can choose your own picture from ``img/custom``; the
  empty border around the car is cut away automatically.

v4.20.16 (01-11-2026)
----------------------

* **Code**

- Updated dependencies: chart.js 4.6.1, @babel/core 8.0.9, @types/node 26.6.6,
  sass 1.106.1 and sass-loader 17.1.0. The dist bundle has been rebuilt.

v4.20.15 (28-10-2026)
----------------------

* **Fixes**

- Graph tooltips: values with decimals (for example a Custom Sensor with 2.19)
  were rounded to whole numbers in browsers with a decimal comma locale,
  because the locale formatted tooltip text was parsed again. The tooltip now
  uses the numeric data point value and honors the decimals setting (#1366).

v4.20.14 (27-10-2026)
----------------------

* **Fixes**

- Evohome/Ramses zone and hot water dials: the override until time is now sent
  as local time. Domoticz copies the digits of the time into the controller's
  clock and ignores the time zone, so with the previous UTC time the setpoint
  fell back at once in time zones other than UTC (#1360).

v4.20.13 (27-10-2026)
----------------------

* **Fixes**

- Evohome/Ramses zone and hot water dials: setting a temperature no longer
  sets the override until time to the moment you entered it (so the zone fell
  back at once) when the boost duration setting is empty. The override now
  defaults to 60 minutes for zones and 30 minutes for hot water, like the dial
  display already did (#1360).

v4.20.12 (25-10-2026)
----------------------

* **Enhancements**

- Fully Kiosk: the progress fill of the charger button runs from ``#C0FCE1``
  at the start to ``#059956`` at the end of the fill and is fully opaque, so the
  color difference is clearly visible.

v4.20.11 (25-10-2026)
----------------------

* **Fixes**

- Fully Kiosk: the progress fill of the charger button showed no visible
  gradient at a partial level, because the gradient was spread over the whole
  bar and only its first part was visible. The fill is now as wide as the
  level and the gradient runs over the filled part, from a light green to a
  dark green.

v4.20.10 (25-10-2026)
----------------------

* **Enhancements**

- Fully Kiosk: the progress fill of the charger button runs from a very light
  green at the start of the bar to a green at the end, without orange or other
  colors.

v4.20.9 (25-10-2026)
----------------------

* **Fixes**

- Garbage: the title of the Garbage widget is right-aligned again like the
  title of other blocks in the non-default themes. ``js/garbageconfig.js``
  forced it to the left in every theme with an inline
  ``text-align: left !important``; now only the default theme keeps it
  left-aligned. The title also loses the extra 5px top margin, so it lines up
  with the titles of neighbouring blocks.

v4.20.8 (25-10-2026)
----------------------

* **Fixes**

- Weather: Weather Underground is no longer supported, because its free API
  stopped. The former ``wunderground``, ``currentweather`` and
  ``currentweather_big`` blocks are shown with the regular weather block
  (OpenWeatherMap or KNMI, ``config['owm_api']``); ``currentweather`` and
  ``currentweather_big`` as a single "now" row.

* **Code**

- The Weather Underground scripts (``js/weather.js``, the unused
  ``js/weather_owm.js``), its settings (``wu_api``, ``wu_city``, ``wu_name``,
  ``wu_country``) and the provider choice in the Widget Editor are removed,
  together with the Skycons icons (about 11 KB less JavaScript).

v4.20.7 (25-10-2026)
----------------------

* **Code**

- Security panel: the hidden device information (bottom left screw) is
  determined without the mobile-detect library, which is removed (about
  38 KB less JavaScript).

v4.20.6 (25-10-2026)
----------------------

* **Code**

- ``playsound``, ``playsoundOn`` and ``playsoundOff`` use the browser's own
  audio element instead of ion.sound (last release 2016). As before, the
  configured file is used first and otherwise the same name in another format
  (mp3, ogg, aac) from the sounds folder (about 12 KB less JavaScript).

v4.20.5 (25-10-2026)
----------------------

* **Code**

- RGB dimmers: ``colorpicker: 1`` (the old Spectrum colorpicker) now shows
  the same colorpicker as ``colorpicker: 2``. spectrum-colorpicker and its
  styles are removed (about 27 KB less JavaScript).

v4.20.4 (25-10-2026)
----------------------

* **Fixes**

- Graphs: the time axis uses the Dashticz language for month and day names,
  and ``displayFormats`` accept the Day.js (moment style) tokens shown in the
  documentation, such as ``'MMM D'`` or ``'ll'``. Formats in the former
  date-fns notation (``'EEE d MMM'``, ``'yyyy'``) keep working.

* **Code**

- The Chart.js date adapter is built on Day.js; date-fns and
  chartjs-adapter-date-fns are removed (about 44 KB less JavaScript).

v4.20.3 (25-10-2026)
----------------------

* **Fixes**

- Calendar, Garbage and F1: all iCalendar data is read with one library,
  `sabre/vobject <https://github.com/sabre-io/vobject>`_. Recurring events
  are expanded according to RFC 5545: biweekly events (``INTERVAL=2``),
  extra dates (``RDATE``), excluded dates (``EXDATE``), moved occurrences,
  the last weekday or day of the month, and yearly events on 29 February.
- Calendar: one broken or endless recurring event is skipped (with a warning
  in the browser console) instead of hiding the whole calendar.
- Garbage: iCal based companies are read by the same calendar bridge on the
  server, so recurring pickup dates are shown as well.

* **Code**

- The calendar ``method`` option is no longer used; methods 0, 1 and 2
  (SG_iCal, om/icalparser and johngrogg/ics-parser) are replaced by
  sabre/vobject 4.6 (PHP 7.4 or newer, ``mbstring``).
- ical.js is removed from the browser bundle.
- The last part of the version number goes up with every change.

v4.20.2 (16-10-2026)
----------------------

* **Fixes**

- Garbage: the HVC option uses the new host ``inzamelkalender.hvcgroep.nl``,
  because ``apps.hvcgroep.nl`` no longer resolves (#1352).
- Calendar: an event that repeats on the last weekday of the month (for
  example ``BYDAY=-1FR``) shows the last one instead of the second-to-last
  one in months with five of that weekday (#1353).

v4.20.1 (11-10-2026)
----------------------

* **Enhancements**

- The version number is shown in the top bar, behind the app title.
- Config menu: the General and Display settings are laid out in two columns,
  with narrower fields and the info icon before the field.
- Device Config: the new **Reverse** display option swaps which state dims the
  icon or image of a tile. By default the icon is dimmed when the device is
  Off; with Reverse (``reverseicon: true``) it is dimmed when On instead.

v4.20.0 (11-10-2026)
----------------------

* **Fixes**

- Layout Editor (classic screens): moving or resizing a tile keeps the icon,
  title and custom fields of its block, and a new separator can be saved.
- Layout Editor: a block with a hand-picked key and a device idx is treated as
  a Custom device, as in the Device Editor.
- Editors: a key with a trailing newline is refused, a title is no longer cut
  in the middle of a character, the LMS settings cannot be overwritten by a
  custom field, and an empty text value of a custom field no longer blocks the
  popup.
- Widget Editor: a block with ``last_update: false`` keeps it when the Widget
  Editor saves, and ``hide_data`` set to ``1`` is read as on.
- Layout Editor (grid): an inline block with an invalid ``htmlfile`` or
  ``frameurl`` is refused, like in the Device Editor.
- CONFIG.js: a number that is not finite (``INF``, ``NaN``) is left out
  instead of breaking the file.
- Device Rules: the custom folder cannot be a program folder, and an
  unchanged CSS file is left alone.
- Fully Kiosk widget: the label of every switch is shown right next to the
  switch, and the switches are laid out in 3 columns (2 columns on a narrow
  screen, 1 on a phone).
- Fully Kiosk settings: the label of every switch is shown right next to the
  switch, and the fields are laid out in 3 columns (2 on a narrow popup, 1 on
  a phone).
- Fully Kiosk settings: the font size field is now in the Display options,
  below the icons.
- The font size field of the F1, TVgids, Weather Info, HP iLO and PostNL
  widgets is now in the Display options below the icons, switches in the
  Widget Config show their label next to the switch, and the Selector Switch
  compact option shows the icon per level in two columns.
- Info in Config no longer shows ``undefined`` after the version number, and
  the update check falls back to the ``master`` branch when ``version.txt``
  does not name a branch.
- Widget Editor: only the first block of a kind (iframe, camera, ...) is
  managed as a widget, so a screen with several of them can be saved again.
- Widget Editor: an empty number setting is no longer written as ``0`` (a map
  with zoom level 0 showed the whole world).
- Layout Editor: no config icon for a special block whose key the Device
  Editor cannot open.
- A setting with a ``;`` in its text (a password, for example) is no longer
  cut off when CONFIG.js is rewritten.
- Saving a grid screen without tiles empties the screen instead of deleting
  it and renumbering the later screens.
- A text value of a custom field that looks like a number or ``true``
  (``007``) stays a string in the Device and Widget Editor.
- The garbage, cors and nocache bridges check the origin of a request; the
  moon phase calculation and its quarter functions work again; the graph
  header expression only takes numeric values.
- The Coins block uses the CoinGecko API (the CoinMarketCap v1 and LiteBit
  endpoints are gone); ``key`` is the CoinGecko coin id.

- Device Editor, review of ``deviceeditor.js``: a block that was saved before
  can be edited again on a classic screen, the same device on two classic
  screens keeps its own block per screen, and the width and height of a
  device are read from the screen being edited.
- Device Editor: the height of the iFrame, Timegraph and Camera quick-add
  popups no longer makes the whole save fail, and the iFrame scrollbars and
  Camera cache switches can be switched off.
- Device Editor: a Timegraph (or another ``widget_*`` block with an idx) stays a
  widget, the topbar and the standby columns are no longer read twice, blocks
  that the editor does not manage are kept on classic and grid screens, and a
  device with its own key is not added a second time on standby.
- Device Editor: the fields ``refresh``, ``server``, ``port``, ``username``,
  ``password`` and ``player`` are only reserved on a Lyrion Music Server
  block, so an iFrame, XMLTV or Camera block keeps its ``refresh``. The
  Lyrion refresh interval and text style are no longer replaced by defaults,
  and a pasted ``:port`` goes to the port field.
- Device Editor: a Calendar with named sources keeps its names and colours,
  accepts numeric names and ``webcal://`` sources and shows the same limits as
  the server; a legacy ``calendars`` widget no longer blocks the save. Graph
  legend, graph type and group by, the F1 UTC offset (half hours) and
  switches written as ``1`` keep their value.
- Device Editor: a Multi Device row keeps its other properties and its
  ``v``, ``s`` and ``12_1`` idx forms, the slide button target is checked,
  the Updated switch is not offered where it has no effect, and the Icon
  switch of a slide button without icon reads as off.
- Device Editor: a second click on Save in a quick-add popup, or on the
  cogwheel, no longer adds a block or a popup twice; a failed save of a
  Layout Editor cogwheel change is rolled back; a save that only half
  succeeded says so; and adding a device while the Layout Editor is open no
  longer loses edits made in the same session.
- Layout Editor cogwheel: the change is written under the key the block
  already has instead of ``device_<idx>``.
- Saving a block with a ``$`` in its key is refused before anything is
  written, and a Calendar widget accepts numeric names and ``webcal://``.

* **Code**

- ics-parser 3.6.0 and PHP 8.1+ deprecation fixes in the iCal bridge.
- New tests for the iCal and garbage bridges, the moon phase, the thermostat
  block, the editors and the language files.

v4.1.7 (10-10-2026)
----------------------

* **Code**

- Dependency updates: swiper 14.3.0, ``@babel/core`` and
  ``@babel/preset-env`` 8.0.7, ``@types/node`` 26.6.4, sass 1.105.1,
  johngrogg/ics-parser 3.6.0 (lock file) and newer versions of the GitHub
  Actions used in the CI workflow.

v4.1.6 (7-10-2026)
----------------------

* **Fixes**

- Weather Info now gets all its data from one source, Buienradar: the current
  weather (temperature, description, icon and wind) comes from the nearest
  Buienradar weather station instead of Open-Meteo, so it no longer
  contradicts the rain radar. A value the nearest station does not measure
  comes from the next nearest one; within 75 km.
- The Weather Info icon and description follow the rain status: while
  Buienradar reports rain right now and the station still reports a dry sky
  (clear, cloudy or fog), the icon becomes a rain cloud and the description
  light rain, rain or heavy rain by intensity. Snow and thunderstorm are kept.

* **Code**

- ``_DASHTICZ_VERSION`` raised to 203.

v4.1.5 (6-10-2026)
----------------------

* **Enhancements**

- New Weather Info widget (Widgets menu, multiple per screen), based on the
  domoticz_weatherinfo plugin: the Buienradar rain forecast (raining now, rain
  expected, rain expected at a time or dry for now) and the current weather of
  Open-Meteo (temperature, description, wind and a weather icon). The options
  of the plugin are settings of the widget: the location (empty = the location
  of Domoticz), the poll interval, the language (Dutch or English) and the
  parts of the text (each shown or hidden, in the order you drag them). An extra row can show the current rain intensity in
  mm/h, and the weather icons are animated (or the plugin's emoji). Both feeds are read through the new bridge
  ``vendor/dashticz/weatherinfo/index.php``.

* **Code**

- ``_DASHTICZ_VERSION`` raised to 202.

v4.1.4 (5-10-2026)
----------------------

* **Enhancements**

- Traffic and Traffic info fetch the RWS feed through a new cached bridge
  (``vendor/dashticz/rws/index.php``) when PHP is the CORS proxy, so several
  widgets share one download.
- Traffic info shows an error message when the feed cannot be loaded.
- New Fully Kiosk widget (Widgets menu, multiple per screen), based on the
  domoticz_fullykiosk plugin: the battery percentage of a tablet, the
  percentage at which its charger is switched next and a switch for the
  charger. Optional automatic charge control with random start and stop
  percentages, a hard minimum and maximum and a 16 hour backup; the battery is
  read through the new bridge ``vendor/dashticz/fullykiosk/index.php``. The
  other devices of the plugin (charging state, screen, screensaver, motion sensor, brightness
  and load start URL) can be added as extra rows (the battery row can be hidden), each with its own switch in
  the settings.

* **Fixes**

- F1 times follow the browser time zone, unless ``f1utcoffset`` is set.
- The F1, TVgids, PostNL and HP iLO widgets no longer fetch twice when they
  are mounted.
- PostNL escapes the error message returned by the server.
- The F1, HP iLO and PostNL caches are written atomically; the TVgids and F1
  bridges keep serving stale data when the source is down.
- The PostNL, HP iLO and TVgids status colours, and the F1 and TVgids lists on
  grid screens, now follow the shared ``--dt-ok/info/warn/error`` tokens and
  one list-widget layout rule.

* **Code**

- New helpers ``DT_function.escapeHtml``, ``t``, ``clampNumber``, ``bridge``
  and ``bridgeError``, and ``dashticz_cached_json()`` in
  ``vendor/dashticz/security.php``.
- New widget manifest ``js/widgets.json``, read by the Device Editor, the
  Layout Editor and ``saveblocks.php``.
- The F1 and TVgids sections of the Device Editor use shared settings-table
  functions.
- The unused ``radars`` option of Traffic info is removed.
- ``_DASHTICZ_VERSION`` raised to 194.
- Faster Playwright CI jobs: 4 parallel workers against a PHP test server with
  4 workers (``PHP_CLI_SERVER_WORKERS``), the browser jobs no longer wait for
  the quality job, the downloaded browsers are cached, and
  ``tests/domoticzblock.spec.js`` waits for the loader instead of a fixed
  second.

v4.1.3 (1-10-2026)
----------------------

* **Enhancements**

- Traffic info can show selected roads as well as everything within a
  distance (#1321). ``filter: 'roads'`` shows only the roads in ``road``, for
  example ``'A4, A17'``, in that order and with at most ``results``
  announcements per road; ``showemptyroads`` also lists a road without
  announcements. Everything can be set in the Traffic information Widget
  Config.

* **Fixes**

- Traffic info: a dash inside a place name (``'s-Hertogenbosch``) no longer
  splits the direction text, and a delay or length of 0 is no longer shown.
- The server-side caches of the F1, HP iLO and PostNL widgets were written to
  ``vendor/custom/cache`` instead of ``custom/cache``, where git did not
  ignore them and a browser could download them. They are now written to
  ``custom/cache``, and the misplaced files are removed.
- ``custom/cache`` is closed to browsers: Dashticz writes a deny-all
  ``.htaccess`` there (Apache), and the Docker nginx configuration blocks
  ``/custom/cache/`` and ``/vendor/custom/``.
- The name of the PostNL cache file, which holds a refresh token, can no
  longer be derived from the e-mail address.

* **Code**

- New ``dashticz_cache_dir()`` in ``vendor/dashticz/security.php``, used by
  the F1, HP iLO, PostNL and XMLTV proxies.
- The F1 section of the Device Editor (``js/deviceeditor.js``) is built from
  one settings table instead of separate functions per field; the fields and
  the saved block are unchanged.
- ``_DASHTICZ_VERSION`` raised to 192.

v4.1.2 (29-9-2026)
----------------------

* **Enhancements**

- The calendar language now follows the general language setting. Previously
  ``calendarlanguage`` defaulted to ``en_US``, so weekdays and months in the
  Calendar block stayed English when ``language`` was set to, for example,
  ``nl_NL`` (#1315). ``calendarlanguage`` now defaults to the value of
  ``language``; an explicitly configured ``calendarlanguage`` still takes
  precedence.
- The default ``calendarformat`` is now ``dd DD-MM HH:mm`` (was
  ``dd DD.MM HH:mm``), so dates show as 29-09 instead of 29.09. A configured
  ``calendarformat`` is not affected.
- The calendar format and language are back in the Settings menu (Localize).
  They stay in sync with the Calendar Widget Config: both edit
  ``calendarformat`` and ``calendarlanguage``.
- Adding a calendar with **Add items > Calendar** now writes ``calendarformat``
  and ``calendarlanguage`` to the config, as Dashticz 3 did.

* **Code**

- ``js/settings.js`` falls back to ``settings['language']`` when
  ``calendarlanguage`` is not configured.
- ``js/savewidgets.php`` also saves settings when no widgets are submitted and
  keeps the saved settings that are not part of the request.

v4.1.1 (27-9-2026)
----------------------

* **Fixes**

- A sub-device that the grid Device Editor stored under a named key, for
  example the current usage of a P1 Smart Meter as
  ``blocks['Stroom_1'] = {idx: '274_1', ...}``, lost its sub-index on the next
  save of that screen: ``idx`` became ``274`` and the tile showed every value
  of the meter instead of the one sub-device (#1309). The ``<idx>_<subidx>``
  form is now kept. A block that already lost its sub-index can be corrected
  by entering, for example, ``274_1`` in the **IDX** field of its Device
  Config.
- An action in a popup that was still opening got lost. Bootstrap ignores
  closing a popup during its fade-in, so an early click on OK, Save or Back, a
  tile picked in the Add items menu, or Continue in the mode-switch warning
  applied its action but left the popup open, and what should follow (for
  example Device Config opening from the Device Editor) never happened. These
  popups now close as soon as they have finished opening. Cancel, the close
  button, Escape and clicks on the background behave as before.

* **Code**

- Custom devices accept an ``<idx>_<subidx>`` idx in ``js/deviceeditor.js``,
  ``js/saveblocks.php`` and ``js/configwriter.php``; live lookups (default
  icon, Dial/Bar support) keep using the base device.
- New ``_hideModal()`` helper in ``js/deviceeditor.js``,
  ``js/widgeteditor.js`` and ``js/components/simpleblock.js`` for popups that
  close after their own actions. This also fixes the intermittent Playwright
  failure of "Calendar Widget Config reloads a legacy single icalurl safely".
- ``_DASHTICZ_VERSION`` (and ``bundle.css?v=``) raised to 191, so browsers
  load the fixed editor scripts instead of a cached copy.

v4.1.0 (27-9-2026)
----------------------

* **Enhancements**

- Rewrote the documentation for Dashticz 4. New pages: **First start** (the
  setup wizard, the write-access check and the Wizard/Custom mode picker), a
  **Wizard mode** section (the topbar, the Screen/Layout Editor and screens,
  the Add items menu, the Device Editor and every Device Config option,
  widgets and Widget Config, the special blocks and Automation) with
  screenshots, and **The Settings menu**. The introduction, installation,
  configuration, screens, columns and troubleshooting pages were updated for
  Dashticz 4, the hand-written configuration guide is now the Custom mode
  guide, and the configuration reference lists ``config_mode``,
  ``client_id``/``client_secret``, ``theme``, ``background_image``,
  ``gridColumns``, ``rowHeight`` and ``topbar_use_png_icons``.
- Widget Config and Device Config (merged in #313, after the 4.0.13 notes):
  every Widget Config uses the same section order (Display options, Settings,
  Custom fields) and one shared two-column layout, including the repeatable
  Calendar/Camera/Radio/Timegraph entries. Fields, headings, buttons and
  controls have one uniform spacing, height and style; add buttons are green
  and labelled, numeric fields use number inputs, and the LMS, PostNL and
  Garbage settings use compact layouts. The Dutch translation is complete and
  the French translation was added for all editor, widget and status texts.

* **Fixes**

- The confirmation shown when switching from Custom to Wizard mode said that
  all blocks, columns and screens are removed from ``CONFIG.js``. Only the
  screen that is shown is converted to a grid layout; the text now says so
  and suggests making a copy of ``CONFIG.js`` first.
- A plain device that the grid Device Editor stored under a named key showed
  the Multi Device **Main IDX** label and its value-row help in Device Config.
  It now shows **IDX** with the device/variable help; a real Multi Device keeps
  **Main IDX**.
- The bolt icon in the Automation heading and the remove (trash) button of an
  automation rule were shown at the global 30px icon size; they are
  text-sized again.
- Stylesheets and the LMS/Garbage config helpers are cache-busted on every
  page load (merged in #313), so browsers no longer keep an outdated copy
  after an update.

v4.0.13 (26-9-2026)
----------------------

* **Enhancements**

- Added a **Text** section to the Device Config of Domoticz devices and
  idx-backed Custom devices (widgets are not affected). Per block you can set
  the **title size** and the **value size** in pixels (6-100) and the text
  **alignment** (Theme default, left, center or right). By default a block
  keeps the font sizes and alignment of the selected theme, or of the base
  style (``css/creative.css``) when no theme is selected; a value set here
  overrides that theme/base setting for this block only. Leaving a size empty
  or choosing Theme default falls back to the theme again. The settings are
  stored in ``CONFIG.js`` as ``fontsize_title``, ``fontsize_value`` and
  ``textalign`` and applied by ``applyBlockTextStyle()`` in ``js/blocks.js``;
  the last-update text keeps its own theme size.

v4.0.12 (21-9-2026)
----------------------

* **Enhancements**

- Added the **F1** widget (Widgets menu, in the "multiple per screen"
  section), based on the `domoticz_F1 <https://github.com/MadPatrick/domoticz_F1>`_
  plugin. It downloads the F1 calendar itself through the same-origin PHP
  bridge ``vendor/dashticz/f1/index.php``, so no Domoticz device is needed.
  Choose per tile with two icon buttons what it shows: the **next session**,
  or **all sessions** of the race weekend (with the race location added to
  the tile title). Options per tile: language, calendar URL per language
  (defaults to the plugin's feeds), UTC offset, poll interval, session filter,
  next-event visibility in days, no-event text, ``hideimageonempty``, an
  optional image before the Next event text and a font size that works like
  the one of the cluster widget. The F1 settings are shown below the
  Title/Icon fields in the Device Config, in two columns. See
  :ref:`f1 <f1>`.

* **Fixes**

- The version is bumped so browsers no longer serve cached editor scripts
  (``deviceeditor.js``, ``widgeteditor.js`` and others are loaded as
  ``file.js?v=<version>``): a stale copy could make saving a second F1 widget
  fail without an error message.
- Saving a second F1 widget no longer drops an early singleton F1 block
  (``type: 'f1'``/``'f1events'``) from the screen: it is kept and converted to
  the per-block F1 settings on the next save.

v4.0.11 (20-9-2026)
----------------------

* **Enhancements**

- Added a **Compact** option to the Device Config of Selector Switches
  (buttons style) with exactly three levels. The block keeps its icon and
  title where every other block has them; the three level buttons (for
  example Open/Half/Dicht) become small icon buttons (chevron up, minus,
  chevron down) below the title. The buttons scale with the block height
  (Layout Editor / configured height), and the level names stay available as
  tooltip and accessible name. The option is stored as ``compactSelector`` in
  ``CONFIG.js`` and is styled in the Modern Dark theme.

v4.0.10 (20-9-2026)
----------------------

* **Enhancements**

- Added the HP iLO widget (Widgets menu): clustered HPE server info read
  from the iLO Redfish API through the same-origin PHP bridge
  ``vendor/dashticz/hpilo/index.php``, based on the domoticz_HP_ilo plugin.
  The rows (server name, model, power, health, uptime as days/hours/minutes,
  fan speed, CPU and inlet temperature, power usage, storage health, SSD
  lifetime, iLO firmware, network, serial number, minimum fan speed, thermal
  configuration and power regulator) are picked and drag-reordered in the
  widget config. iLO host, port, credentials, poll interval and font size are
  widget settings.
- The Widgets menu cards are now sorted alphabetically.
- The Widgets menu now shows four cards per row (slightly smaller cards,
  same menu width).

v4.0.9 (14-9-2026)
----------------------

* **Fixes**

- Fixed the plain Thermostat/Setpoint block's plus/minus buttons silently
  doing nothing (issue #1292): the v4.0.0 typography stabilization
  renamed the block's value span from ``class="state"`` to
  ``class="value"`` in ``tpl/thermostat_block.tpl``, but
  ``js/tempcontrol.js``'s click handler still looked up the old
  ``.state`` class, so it always read an empty selection, never parsed a
  valid current value, and never sent the ``setsetpoint`` command.
  Updated the selector to ``.value`` to match the current template.

v4.0.8 (13-9-2026)
----------------------

* **Fixes**

- Modern Dark: reverted block backgrounds (``--main-bg``) back to a flat
  color, undoing an earlier gradient experiment for this theme
  specifically. Liquid Glass Blue and Liquid Glass Grey are unaffected.

v4.0.7 (12-9-2026)
----------------------

* **Enhancements**

- Blinds/Dimmer slider: the up/down/stop action buttons and their icons
  (32px/12px), and the percentage scale labels beside the track (12px,
  16px for the tick bold-highlighting the current value), are now bigger
  touch targets - 38px/14px and 14px/16px respectively - on the Modern
  Dark, Liquid Glass Blue and Liquid Glass Grey themes.

* **Code**

- Redesigned the slider's drag handle in ``css/creative.css`` itself (so
  it applies to every theme, and to both the Blinds and Dimmer variants
  that share this component): previously a small 16px round dot in a
  light grey fill, it's now a rounded rectangle spanning the full width
  of the track (16px tall, 6px corner radius, a softened white border),
  filled with a dark green pulled from the same palette as the track's
  own fill gradient.

v4.0.6 (10-9-2026)
----------------------

* **Enhancements**

- Custom Device editor: the IDX field now also accepts ``v<idx>`` to
  reference a Domoticz user variable, alongside the existing plain-integer
  device idx (and ``s<idx>`` for a scene/group). The runtime already
  resolved this format; only the visual editor and its server-side
  validation were missing it, so a variable-backed device previously had
  to be added by hand-editing CONFIG.js.

* **Fixes**

- The Device Config popup opened from a tile's own Settings/gear icon
  still only accepted a plain positive integer IDX, in a field that
  cannot even display ``v<idx>`` - reopening an already-created
  variable-backed Custom/Multi Device left it empty, silently failing
  every save from that popup, including unrelated changes like the Last
  update checkbox.

- The (grid) Layout Editor classified a variable-backed Custom Device as
  an unrecognized block shape, so the tile lost its config (cog) icon
  entirely once the Layout Editor was involved, even though its Device
  Config popup worked fine everywhere else.

- Custom/Multi Device's Last update checkbox had no effect when
  unchecked - the property was omitted instead of written as ``false``,
  so the block silently kept following the global Last update setting.

v4.0.5 (6-9-2026)
----------------------

* **Enhancements**

- Traffic info widget: switched to RWS (Rijkswaterstaat)'s public traffic
  API - it needs no API key at all, unlike ANWB's traffic API, which no
  longer issues new keys. There is no longer a provider choice; the widget
  always uses RWS.

- Traffic info widget: added an optional ``maxDistance`` (km) filter, since
  a nationwide list can get too long for the block. Configurable per widget
  instance from the Widget editor's Traffic information quick-add, alongside
  optional latitude/longitude overrides that default to Domoticz's own
  configured system location.

- Traffic info widget: the Traffic jams and Roadworks toggles, and the Max
  results field, are now dedicated controls (the toggles as on/off
  switches) in the Widget editor's Traffic information quick-add, instead
  of showing up as raw rows in the generic Extra fields editor.

* **Fixes**

- Traffic info widget: none of a widget's Traffic jams/Roadworks/Max results
  settings were actually saved - ``js/savewidgets.php``'s request handler
  had no case reading these fields from the submitted widget at all, so
  ``_widgetBlockProps()`` fell back to its own hardcoded (ANWB-era) defaults
  on every single save, silently discarding whatever was actually
  configured. Re-opening an already-placed widget's config now also
  correctly reads its current settings back from its own saved block,
  instead of only ever showing catalog defaults.

v4.0.4 (5-9-2026)
----------------------

* **Fixes**

- Sunrise/sunset widget: a custom ``block.addClass`` was silently
  ignored. ``renderSunrise()`` builds its own markup instead of
  going through ``js/dashticz.js``'s ``renderBlock()`` (which every
  other block relies on for this), so it never applied it - now
  read and applied directly.

- Sunrise/sunset widget: the Icon checkbox now defaults to on. It
  has an obvious default icon (``fas fa-sun``), unlike iframe (which
  has none to guess and keeps the old off-by-default behaviour for a
  hand-written CONFIG.js block with no ``icon`` field).

- Sunrise/sunset widget: the title now carries the standard
  ``.dt_title`` class (its font-size/margin overridden back down to
  this small tile's compact size) so a theme's ``.dt_title``
  alignment rules - e.g. a theme that right-aligns block titles -
  apply here too, instead of the title always sitting left-aligned
  regardless of theme.

- Sunrise/sunset widget: the title stayed left-aligned on Modern
  Dark and both Liquid Glass themes even after the ``.dt_title``
  fix above, since those themes actually right-align every device
  block's title via ``.mh { text-align: right !important }``, not a
  generic ``.dt_title`` rule - and Sunrise's header never carries
  ``.mh``. Added an explicit title-alignment override to all 3
  theme files instead, matching the existing ``.slide .dt_title``
  override already there.

- Sunrise/sunset widget: that theme override still had no visible
  effect, because ``.sunrise-header`` shrank to fit just the
  icon+title's own width, leaving ``text-align`` nothing to push
  against. It's now a flex row stretched to the tile's full width,
  with the title given ``flex: 1`` to actually fill the remaining
  space, so a right-aligned title now visibly sits at the tile's
  right edge - icon-left/title-right, like every other block.

- Sunrise/sunset widget: added a Data toggle to its Widget Config
  (hides the sunrise/sunset time row while keeping icon/title,
  matching a device's Data option) - the only catalog widget whose
  renderer actually reads it, so the button only appears there.

- Every catalog widget's Config popup was missing the Background
  toggle (#170) that Device Config already had.
  ``js/components/button.js``'s ``enhancePopups()`` matched
  ``#we-config-popup`` as a class selector (``.we-config-popup``)
  instead of the id it actually is, so the toggle never got
  injected into Widget Config at all.

- Moon, Weather/Wunderground and Spotify build their own markup
  instead of going through the standard rendering path, so their
  configured Icon/Title were silently dropped entirely - all three
  now paint them via the same ``.col-icon``/``.icon`` and
  ``.dt_title`` classes every other block uses, so a theme's
  icon-size and title styling applies to them too.

- The OWM widget replaced its entire themed block - icon and title
  included - with its own embed on every update, instead of only
  updating its own content area.

- Graph's header icon had a hardcoded pixel size, and Sonarr's icon
  was missing the class its own icon column already required to be
  themed - both now follow a theme's icon size. Each widget's other
  custom styling (Graph's icon color, Sonarr's title position) is
  unchanged.

- The title-alignment fix earlier only covered Sunrise. Any widget
  rendered via the standard path (e.g. the 112/alarmmeldingen
  widget) never carries the class only real Domoticz devices get,
  so it still had no theme-driven title alignment. Replaced the
  Sunrise-only override with a plain title-alignment default in all
  3 theme files, which existing more specific title overrides still
  take precedence over.

- Sunrise, Moon, Weather and Spotify only ever read a plain font
  icon, never a custom uploaded image - the Widget Editor's Icon
  field can be switched to an image instead, so picking one
  rendered nothing. All four now support both.

- The real Weather widget's icon and title were still invisible in
  practice, despite already being present in the markup: it scales
  its own tile's font-size dynamically based on width for its
  internal forecast content, and the icon/title inherited that same
  font-size chain, so an early, still-zero-width layout pass could
  shrink both down to nothing. The OWM widget does the same internal
  scaling and had the identical risk. Both now pin their icon and
  title to a stable size, unaffected by that internal scaling.

- The actual reason the Weather widget's icon and title never
  appeared: as soon as forecast data arrived, its own refresh logic
  replaced the entire widget - icon and title included - with just
  the forecast tiles. It now only replaces its own forecast content,
  leaving the icon and title in place.

- That fix left the Weather widget's forecast days stacked on top of
  each other instead of side by side, since they'd relied on being
  a direct child of the widget's own row layout to line up. They're
  back in a row again.

v4.0.3 (4-9-2026)
-----------------

* **Fixes**

- A viewport/orientation change could leave the active screen
  scrolled off-canvas to the side, with no way back short of a
  reload. ``startSwiper()``'s Swiper instance positions slides
  purely via CSS transform, but some browsers (reproduced
  consistently in headless Chromium) could leave the ``.swiper``
  container's native ``scrollLeft`` stuck at a nonzero value after
  a resize landed mid-reflow. A window resize handler now forces
  it back to ``0``.

* **Code**

- Added a ``.githooks/pre-push`` hook that runs ``npm run
  format:check && npm test`` before every push. The existing
  pre-commit hook only checked formatting, so a broken test could
  still reach a push and only get caught by CI.

- Set ``expect.toHaveScreenshot.maxDiffPixelRatio`` to ``0.02`` in
  ``playwright.config.js`` so the visual-regression suite tolerates
  sub-percent rendering noise (anti-aliasing/font hinting) instead
  of failing pixel-exact snapshot diffs a human wouldn't perceive
  as a real change.

- Root-caused the actual recurring CI flake: a chromium-only
  drag-and-drop assertion in ``tests/gridlayout.spec.js`` ("places
  blocks at explicit coordinates and stacks on mobile") that turned
  out to be the scrollLeft bug above, not test flakiness -
  Playwright's webkit job had passed in every failing run sampled,
  so the working assumption that webkit was the flaky browser job
  did not hold up. Verified with 14 repeated local runs of the
  previously-failing test (0 failures) plus a new source-shape
  regression test for the resize handler.

v4.0.2 (3-9-2026)
-----------------

* **Fixes**

- Hardened Automation rule cleanup so a device's saved rule source
  is only deleted when its last dashboard occurrence is actually
  removed, tracked via a new ``dashboardDeviceOccurrenceCount()``
  across classic screens/columns, grid screens, responsive layouts
  and standby views.

- A sub-device's bare base idx is no longer treated as its own
  removable Automation source, since it is ambiguous with the main
  device's own source and deleting it on sub-device removal could
  have wiped the main device's rule.

- Prevented ``update.sh``/``updatebeta.sh`` from appending config
  assignments onto a first-run ``#EMPTY#`` ``CONFIG.js`` placeholder,
  which would have made it invalid JavaScript and broken the setup
  wizard.

- Blocked dotfile exposure (e.g. ``.git``, ``.env``) through the
  Docker Nginx config, while still allowing ACME ``.well-known``
  challenges.

* **Code**

- Enabled the CI workflow to also run on pushes to ``master``, not
  just ``beta``/``develop``/``test``.

v4.0.1 (3-9-2026)
-----------------

Master version derived from beta 4.0.1. See below.

v4.0.1 (2-9-2026)
-----------------

* **Enhancements**

- Major dependency refresh: updated every outdated package one at a
  time with full verification between each - ``webpack`` 5.110.3,
  ``css-loader`` 7.1.5, ``@types/node`` 26.4.1, ``webpack-cli``
  7.2.3, ``babel-loader`` 10.1.1, ``sass-loader`` 17.0.1,
  ``@babel/core`` 8.0.1, ``@babel/preset-env`` 8.0.2,
  ``@fortawesome/fontawesome-free`` 7.3.1, ``jquery`` 4.0.0,
  ``ical.js`` 2.2.1 and ``swiper`` 14.2.0. ``jquery-migrate`` 4.0.2,
  previously an unused devDependency, is now actually wired into the
  bundle as a runtime safety net for the jQuery 4 upgrade.

* **Fixes**

- Fixed ``loadConfig()`` crashing on every dashboard load under
  jQuery 4 ("Cannot read properties of undefined (reading 'trim')")
  - jQuery 4's script transport no longer hands ``dataFilter`` any
  response text, so ``CONFIG.js`` is now fetched as plain text and
  evaluated explicitly via ``$.globalEval``.

- Fixed every jQuery UI widget (``.slider``/``.draggable``/
  ``.sortable``/...) silently failing under jQuery 4
  ("$x.slider is not a function") - ``jquery-ui-dist``'s own nested
  ``jquery@3.x`` dependency was getting bundled as a second, isolated
  jQuery instance. A webpack ``resolve.alias`` now forces one
  canonical jQuery everywhere.

- Fixed an ``aria-hidden``/focus violation on the blinds/dimmer
  slider's tick scale (``tabindex="-1"`` added to the tick buttons,
  which stay clickable but drop out of the tab order).

- Dropped the ``ios_saf 9`` browserslist target (FontAwesome 7 ships
  woff2-only fonts, unsupported on iOS 9) and raised
  ``package.json``'s ``engines.node`` to match the new devDependency
  floor.

- Resolved a high-severity ``fast-uri`` advisory (transitive
  build-time dependency) via ``npm audit fix``.

* **Code**

- Replaced 15 deprecated ``.click()``/``.blur()`` jQuery event
  shorthand calls with ``.on()`` across ``js/switches.js``,
  ``js/components/graph.js``, ``js/dashticz.js``, ``js/blocks.js``
  and ``js/tempcontrol.js``.

- Bumped ``dist/bundle.js``'s cache-bust version so browsers that
  already loaded an earlier build actually fetch the updated bundle.

- Verified after every change with ``npm run format:check``, the
  full ``node --test`` suite, and a production build from a clean
  ``npm ci``, plus targeted live-browser verification
  (Playwright/Chromium) of the ``loadConfig`` and jQuery UI fixes,
  and end-to-end manual testing on a live Domoticz dashboard.

v3.45.14 (2-9-2026)
-------------------

* **Code**

- Updated ``browserslist`` (4.28.5 to 4.28.8) and its transitive data
  packages (``caniuse-lite``, ``electron-to-chromium``,
  ``node-releases``, ``baseline-browser-mapping``,
  ``update-browserslist-db``) to their latest releases, matching the
  equivalent Dependabot proposal. Only ``package-lock.json`` changed;
  no direct dependency ranges in ``package.json`` were affected.

v3.45.13 (30-8-2026)
--------------------

* **Enhancements**

- Garbage widget: added ``row1_fontsize``/``row1_color`` and
  ``row2_fontsize``/``row2_color`` block parameters (also settable
  globally via CONFIG.js as ``garbage_row1_fontsize`` etc., and from
  the dashboard's Settings menu) so the topmost (soonest) pickup line
  can get its own font size/color, independent of the per-garbage-type
  color from ``use_colors``. The row-position style is applied after
  sorting on date, so row 1 always corresponds to the actual first
  rendered row rather than depending on a trashtoday/trashtomorrow
  date match, and its color takes precedence over the per-type color
  when set.

- Laid out the garbage widget's Settings menu on/off switches (Hide
  icon, Icon colors, Text colors, Custom names, CORS Prefix) two per
  row instead of stacked full-width, via a new ``.settings-switch-grid``
  CSS class applied by a dedicated ``renderGarbageWidgetSettings()``
  that groups consecutive checkbox rows. Also shortened the CORS
  Prefix label across every language file by dropping its redundant
  "(Default is on)"-style parenthetical - already covered by its own
  help tooltip - so it fits the narrower half-width column.

* **Fixes**

- Fixed the Layout Editor showing a rendered repeatable Graph widget
  as a generic arrows-only drag control instead of the standard
  configuration cog. Render-time key-as-type hints are now accepted
  by both the Layout Editor and Device Editor Graph recognition, so
  clicking the cog opens that Graph widget's configuration. The popup
  now also exposes the same dedicated Devices, graph type, Group by,
  legend and height controls as Widget Config, while advanced Graph
  options remain available under Custom fields.

* **Code**

- Exposed the same four fields in both the dashboard Settings menu
  (js/settings.js) and the Widget Config editor (js/widgeteditor.js).
  Verified with the full node --test suite.

- Added source and Playwright regressions covering the Graph widget's
  configuration cog, its shared Graph controls and canonical save
  path.

v3.45.12 (29-8-2026)
--------------------

* **Enhancements**

- Added a dedicated ``--font-device-title`` option to the Theme
  settings menu, its custom.css save allowlist and the English/Dutch
  labels. Device titles can now be adjusted independently from both
  header/title-bar text (``--font-large``) and data/status text
  (``--font-small``).

* **Fixes**

- Fixed the legacy column layout becoming unstable when a device title
  wrapped under newer Chromium font metrics. The default and White
  layouts retain the classic 12px device-title size, while Modern Dark
  and both Liquid Glass themes retain their existing 18px appearance;
  no block dimensions, packing rules or device functionality changed.

* **Code**

- Restored all per-block Chromium visual regression screenshots. Each
  component screenshot now hides neighbouring blocks with
  ``visibility:hidden`` while preserving their float positions, so one
  overflowing neighbour cannot make unrelated component snapshots fail.
- Added explicit browser regressions for independent title/data sizing
  and overlapping legacy-column block rectangles, plus source tests for
  the new theme variable wiring. CI now also runs on direct pushes to
  ``beta``.


v3.45.11 (28-8-2026)
--------------------

* **Enhancements**

- Added a third configurable font-size variable, ``--font-update``, to
  the Theme settings menu's Font size section, and relabeled the
  existing ``--font-small``/``--font-large`` fields to match their
  actual on-screen roles: Tekst Data (``--font-small``, a block's
  title/state/value text), Tekst Titel (``--font-large``, a block's
  own titlebar text via ``.blocktitle .dt_title``/``.miniclock``), and
  the new Tekst Update (``--font-update``, a block's last-update
  timestamp - ``css/creative.css``'s ``.lastupdate`` rule, previously
  a hardcoded, unthemed 10px regardless of theme). ``--font-update``
  is wired through the same generic CSS-variable settings panel, save
  endpoint (``js/savecustomcss.php``) and custom.css override
  mechanism the other Font size/Icon size fields already use - just
  added to the existing ``_THEME_FONT_VARS`` array and server-side
  allowlist, no new plumbing needed. Set new defaults on the Modern
  Dark, Liquid Glass Blue and Liquid Glass Grey themes: Tekst Data
  16px, Tekst Titel 18px, Tekst Update 12px (previously font-small/
  font-large were 18px/24px, and last-update was fixed at 10px on
  every theme); the base/default theme is unchanged (font-small 12px,
  font-large 24px, and a new font-update default of 10px matching its
  previous ``.lastupdate`` size). Relaid the Theme settings panel's
  Font size and Icon size sections as two side-by-side columns - fonts
  on the left, icons on the right - each stacked vertically in its own
  single-column grid, replacing the previous layout where each
  section's fields were paired side by side in a 2-column grid (which
  stopped working cleanly once Font size grew to three fields). Also
  changed the Modern Dark theme's ``--border-color-block`` from
  ``rgba(112, 160, 218, 0.2)`` to ``rgba(112, 160, 218, 0.3)`` for a
  more visible block border.

* **Fixes**

- Fixed the Device Config popup's Automation (Device Rules) section
  being missing entirely for devices placed on grid layout screens
  whose CONFIG.js block key isn't the Dashticz-auto-generated
  ``device_<idx>`` pattern - any block given a friendly/custom key,
  common on screens 2 and 3, is classified as ``specialType:'custom'``
  purely by naming convention (``_specialFromReference()``), and the
  ``data-block-kind="special"`` tagging added to keep Automation off
  truly idx-less specials (Title, Separator, ...) was keyed off that
  same blunt ``isSpecial`` flag, stripping Automation from these
  still-live devices too. ``js/deviceeditor.js``'s popup root now
  computes ``hasLiveDevice`` the same way the existing ``idxLabel``
  logic already does (``(isCustom || isGroupBlock) && special.idx``),
  so Automation now attaches wherever a real Domoticz device is behind
  the block, regardless of screen or block key naming, while staying
  correctly excluded for genuinely idx-less specials.

- Fixed the Theme settings menu's Tekst Data field (``--font-small``)
  also resizing a block's own title text (its device/row name, e.g.
  "Socket3") as a side effect, with no way to size the two
  independently - ``.title``, ``.state`` and ``.value`` all shared
  ``--font-small``. ``.title`` (in ``css/creative.css`` and the Modern
  Dark, Liquid Glass Blue and Liquid Glass Grey themes) now uses
  ``--font-large`` like ``.blocktitle .dt_title``/``.miniclock``
  already did, so Tekst Titel governs a block's title text and Tekst
  Data is left controlling only ``.state``/``.value``. Reordered the
  Theme settings menu's Font size fields to Tekst Titel, Tekst Data,
  Tekst Update (previously Data, Titel, Update), and raised the Modern
  Dark, Liquid Glass Blue and Liquid Glass Grey themes' Tekst Data
  (``--font-small``) default from 16px to 18px, now that it only
  affects ``.state``/``.value``.

* **Code**

- Removed ``CHANGES.md``, a hand-maintained changelog superseded by
  ``version.txt``/``docs/releasenotes/releasenotes.rst`` and stale by
  several versions (its newest entry was 3.43.0, several releases
  behind this one). ``tests/source.test.js``'s calendar-editor-
  documentation test no longer reads it, keeping only its README.md
  assertions.

- Verified the Theme settings menu fix and reorder with the full node
  --test suite (201 tests) and Prettier's format check.

- Routed every hardcoded bilingual (English/Dutch) UI string still
  living directly in JavaScript through the existing ``lang/*.json``
  translation system instead, matching the established
  ``_translations()`` pattern (JSON is the source of truth per active
  locale, JS keeps only an English fallback-of-last-resort) already
  used elsewhere in the codebase. Fixed across every file found still
  bypassing it: ``js/devicerules.js``'s Automation editor (55
  label/help/validation strings, previously selected via a
  ``/^nl/i.test(window.config.language)`` check against two
  hand-written ``nl``/``en`` objects), ``js/customfieldpresets.js``'s
  suggestion-menu labels/categories and all 46 presets'
  descriptions/examples (previously an ad-hoc ``currentLanguage()``
  heuristic plus inline ``preset.en``/``preset.nl``/``preset.nlExample``
  fields), ``js/customfieldsetoptions.js``'s menu labels and all 76
  per-field suggested-value descriptions across 23 fields (previously
  inline ``entry[1]``/``entry[2]`` English/Dutch pairs and one
  un-namespaced ternary), and ``js/components/haymanclock.js``'s
  day/hours/minutes/seconds fallback labels (previously a
  ``settings.language.indexOf('nl')`` check; the moment.js-locale
  primary source is unchanged). New ``settings.devicerules``,
  ``settings.customfieldpresets``, ``settings.customfieldsetoptions``
  and ``settings.haymanclock`` namespaces were added to
  ``lang/en_US.json`` and ``lang/nl_NL.json`` - every other locale
  already picks up the English text automatically via
  ``loadLanguage()``'s deep-merge-onto-English fallback.
  ``js/customfieldpresetbehavior.js``'s search-matching, previously
  coupled to the old ``preset.en``/``preset.nl`` fields, now reads
  through two newly exported
  ``DashticzCustomFieldPresets.description()``/``example()`` helpers
  instead. ``css/creative.css`` and ``js/blocks.js`` were specifically
  audited and confirmed to already be free of hardcoded bilingual
  text.

- Verified with the full node --test suite (201 tests, including an
  updated Automation-on-custom-key source assertion and a jQuery
  ``$.extend`` mock addition to the existing ``devicerules.js`` vm
  test harness), Prettier's format check, and a production build.

- Verified the Theme settings menu changes with the full node --test
  suite (201 tests), Prettier's format check, and a production build.

v3.45.10 (27-8-2026)
--------------------

* **Enhancements**

- Standardized typography across every configuration/editor dialog
  (Settings, Device Config, Widget Config, Screen Editor popups, the
  Layout Editor's floating toolbar, and every Add
  Device/Widget/Group/HTML/iFrame/Custom/Multi-device dialog), without
  touching css/creative.css or normal dashboard typography. Added
  css/config-typography.css - loaded by js/main.js immediately after
  creative.css so it wins the cascade on shared specificity - defining
  one font-family (system-ui, -apple-system, "Segoe UI", Roboto,
  "Helvetica Neue", Arial, sans-serif) and four explicit sizes via
  --dt-config-font-* CSS variables: 18px modal/panel titles, 14px
  section headings/body text/inputs/selects, 13px field
  labels/buttons, 12px help/metadata text - technical identifiers
  like IDX badges keep/gain a monospace face.

* **Enhancements**

- Added a small dot indicator in a device block's bottom-left corner,
  shown whenever the block has at least one enabled Automation
  (Device Rules) rule configured for it. Opt out per block via
  ``automation_indicator: false``; the indicator updates live on the
  next device update, no page reload needed.

- Extended the Device Config popup's custom-field suggestion systems
  (field-name presets and value suggestions) to also cover the Widget
  Editor's own custom fields, filtered to a block-type-agnostic
  preset subset (``addClass``, ``popup``, ``url``, ``newwindow``,
  ``backgroundimage``, ``backgroundsize``, ``backgroundopacity``)
  instead of every device-oriented preset (``textOn``, ``iconOn``,
  ``batteryThreshold``, ...) that would never apply to a widget.

* **Fixes**

- Fixed the Automation (Device Rules) section attaching to the
  Device Config popup even when editing a special block (Title,
  Separator, Group, HTML Block, LMS, Custom Device, Multi Device,
  iFrame, Calendar, Public Transport, Timegraph, XMLTV Guide) - that
  popup is reused for both real Domoticz devices and re-editing
  already-placed specials, but Device Rules only recognized it by DOM
  shape, not block type, so a special whose only real control is an
  icon/image pulldown still got an unrelated Automation section, even
  though it has no live Status/nValue to trigger from.

- Fixed the icon/image pulldown (a ``<select>``, not a free-text
  field) itself triggering a field-name suggestion menu, in both the
  Device Config and Widget Editor popups.

- Fixed several real sub-12px or inconsistent config-menu sizes:
  Bootstrap's un-sized .form-control/.form-select (16px) and
  .form-text/.small (as low as 9-11px, inherited from the dashboard's
  small global body font-size) are normalized within scope; creative.css
  config classes stuck at 11px (.de-device-type, .de-device-field
  label, .we-field-label, .dle-size-label, .dle-pending-badge) and the
  Settings modal's 17px brand title, 13px section headings, 1.15rem
  (~18.4px) Update button and 12px field labels are corrected via
  narrowly-scoped overrides (creative.css itself is unedited); each
  widget-gallery card's 18px/700 title (previously matching the
  popup's own modal-title size) becomes 14px/600. A global
  ``select, select option { font-size: 16px !important; }`` dashboard
  rule and creative.css's relative ``.btn { font-size: 120% }`` (which
  would otherwise inflate from ~13.2px to ~16.8px, along with every
  button's 1em-sized footer icon, once these dialogs got their own
  explicit baseline) are overridden with matching
  !important/explicit rules scoped to config dialogs only. Six
  hardcoded 11px inline .form-text styles and one 13px/700 inline
  section heading in js/widgeteditor.js are corrected directly. Two
  vendored Spectrum colorpicker sizes (.sp-cancel 11px, .sp-dd 10px)
  in css/plugins.css are bumped to 12px.

* **Code**

- Verified with the full node --test suite (201 tests), Prettier's
  format check, a production build, and live Playwright rendering
  (desktop and 390px-wide mobile viewports) of the Settings modal,
  Device Editor, Add Custom Device, Widget gallery, a Widget Config
  section, the Layout Editor toolbar, and the automation indicator's
  present/absent/opted-out/live add-remove behavior, confirming every
  computed font-size/font-family matches the new scale with no
  visible config text below 12px.

v3.45.8 (26-8-2026)
-------------------

* **Enhancements**

- Added repeatable iFrame, Calendar, Public transport, Timegraph and
  TV Guide (XMLTV) blocks (Screen Editor's Widgets catalog, each card
  now behaving like LMS's own): each can now be placed any number of
  times on a dashboard, with fully independent settings per instance -
  previously each was a singleton in the catalog (one fixed widget_*
  block, one shared config for every added instance), addressing
  `issue #201 <https://github.com/MadPatrick/dashticz/issues/201>`_'s
  request for per-instance widget settings similar to LMS.

- Added M3U/M3U8 playlist support to the StreamPlayer widget. A
  playlist placed at ``custom/radio_playlist.m3u`` (``#EXTINF`` tags
  ``tvg-name``/``tvg-logo``/``tvg-id``/``group-title``, followed by
  the stream URL) is loaded automatically when present and valid,
  with a station-selection popup grouped by ``group-title`` and
  sorted; the widget falls back to the existing configured track list
  when the file is missing, empty or invalid. When a station's
  ``tvg-id`` matches a locally stored logo in ``img/custom/radio/``,
  that local image is preferred over the playlist's own remote
  ``tvg-logo`` URL.

- Added an optional CSS action to Device Rules Automation's "Put text
  in another device" action, so a border/background/banner can be
  applied to the text action's own target device, in sync with the
  same trigger - previously CSS could only target the current device.
  The new "Also apply CSS to target device" toggle
  (``rule.actions.text.css`` in the schema) reuses the existing
  background/border/banner style controls, and only ever applies
  while the parent text action is itself enabled and targeted, so
  there is never a border with no active text rule behind it. The new
  class is generated and cleaned up through the same
  ``setRuleClassState()``/``cleanupSourceStates()`` machinery already
  used for the current-device CSS action, with its own managed class
  name (suffixed ``_text``) so it can never collide with the
  current-device action's class for the same rule.
  ``js/savedevicerules.php`` gained matching
  normalisation/validation and CSS generation for the nested action.

* **Fixes**

- Fixed the local-logo matching being completely inert as originally
  submitted: the widget called ``vendor/dashticz/streamplayer.php``
  to resolve a station's ``tvg-id`` to a local filename, but that
  endpoint didn't exist, so the lookup always 404'd and silently fell
  back to no local logos at all. Added it, following the existing
  ``listcustomicons.php``/``listbackgrounds.php`` pattern (same-origin
  GET only, ``scandir()``'d against a real path, image-extension
  allowlist, symlinks rejected).

- Async playlist/logo loading is now guarded by a per-instance
  generation token so a rerender never duplicates event handlers or
  leaves stale UI state behind.

- Fixed Automation trigger comparisons (greater than/less than/etc.)
  failing on Domoticz values that glue a unit straight onto the
  number with no space (e.g. a pressure sensor's Data/sValue reading
  "1,8Bar") or mix a thousands separator with a decimal comma (e.g.
  "1.020,5 hPa"). ``numericValue()`` (js/devicerules.js) now extracts
  the numeric run from the value first and, when both '.' and ','
  appear, treats whichever comes last as the decimal separator,
  instead of naively replacing only the first comma - which
  previously truncated a value like "1.020,5" at the thousands
  separator.

- Fixed the Automation editor's "Add CSS to current device" and "Put
  text in another device" checkboxes rendering as small native
  checkboxes instead of matching the size of the Condition/Style
  dropdowns and the popup's own top-level Automation switch - both
  now use the existing ``.de-switch`` class (css/creative.css)
  already standard for every other Device Config switch, instead of
  a plain unstyled checkbox.

- Fixed a validation bug introduced by the new text-action CSS
  toggle above: ``normaliseRules()`` (and the matching PHP
  normaliser) only auto-generated a fallback CSS class name for a
  *disabled* action, so a rule saved before that action's CSS toggle
  existed - or before it was ever turned on - rendered the "CSS
  class" field empty. Enabling the toggle and saving then failed with
  "Automation: gebruik een geldige CSS-class", even though saving
  itself would have auto-filled a valid name. Both normalisers now
  always keep a valid class name pre-filled, matching how a
  brand-new rule already behaved.

* **Code**

- Every one of the five is implemented by extending the same
  managedSpecials mechanism already used for Group/HTML Block/LMS
  rather than the catalog's singleton selectedWidgets/blockKey
  pattern, each with its own quick-add popup
  (js/deviceeditor.js). iFrame/Calendar/Public transport/TV Guide are
  recognized by their own component's existing field-shape dispatch
  (frameurl/icalurl/station-or-tpc/xmltvurl, no explicit type,
  mirroring HTML Block's htmlfile); Timegraph, whose component
  requires an explicit type:'timegraph', is recognized and written the
  same way Group/LMS already are. Every existing singleton catalog
  widget is untouched and keeps working exactly as before - Calendar's
  multi-source/color-picker config and TV Guide's global
  settings['xmltv_*'] fallback remain available there. Also fixed the
  new iFrame popup's two checkboxes rendering as plain unstyled
  Bootstrap checkboxes instead of the app's standard 38x20px blue
  switch (.de-switch, already the documented standard class in
  css/creative.css for exactly this case) - every checkbox added
  across all five new popups uses it from the start. The Widgets
  catalog modal now visually separates the two kinds of card under
  their own heading - "Widgets (once per screen)" for the remaining
  singleton cards and "Widgets (multiple per screen)" for the six
  repeatable cards (iFrame/Calendar/Public transport/Timegraph/TV
  Guide/LMS) - instead of mixing both in one grid. Refactored the
  special-block kind lists that had grown into a hand-duplicated
  ``kind === 'x' || kind === 'y' || ...`` chain repeated at up to 10
  call sites across js/deviceeditor.js, js/layouteditor.js and
  js/saveblocks.php into a small number of named, shared arrays
  declared once per file, each call site now doing a plain
  ``.indexOf(kind) > -1`` membership check instead - a behavior-
  preserving refactor (every array's contents were extracted 1:1 from
  the chain it replaces) fixing a recurring structural pain point:
  those duplicated chains, and the test assertions matching their
  exact literal multi-line text, were a frequent source of merge
  conflicts between feature branches touching nearby special-block
  code. A future repeatable special now touches one line per array
  instead of up to 10 separately-duplicated chains, and the
  corresponding test assertions were rewritten to check each array's
  declaration/membership directly. Verified with the full node --test
  suite (183 tests, including source-shape assertions updated for each
  new kind) and Prettier's format check; live browser verification of
  the Screen Editor flow was not possible in this environment (no
  Domoticz/Docker stack available).

- Fixed Prettier formatting mismatches in
  ``js/components/streamplayer.js`` and
  ``js/components/streamplayer.css`` (no functional change) that were
  failing CI's ``format:check`` job on Node 20/22/24.

- Verified with the full node --test suite (184 tests, including a
  new ``php-security.test.js`` regression test for the new endpoint)
  and Prettier's format check.

- The text action's own CSS class is generated and cleaned up through
  the same ``setRuleClassState()``/``cleanupSourceStates()``
  machinery already used for the current-device CSS action, extended
  to also track a second, independent ``{id, target, action}`` entry
  per rule instead of a new state system. Verified with the full node
  --test suite (192 tests, including new coverage for the text
  action's own CSS applying/clearing with its trigger, for the PHP
  writer's matching normalisation and CSS generation, and for a
  disabled action always normalising to a non-empty class name both
  client- and server-side) and Prettier's format check.

v3.45.9 (27-8-2026)
-------------------

* **Enhancements**

- Extended the repeatable-widget mechanism (iFrame/Calendar/Public
  transport/Timegraph/TV Guide, addressing
  `issue #201 <https://github.com/MadPatrick/dashticz/issues/201>`_)
  to two more widgets: Camera (a single image URL, required, plus an
  optional MJPEG video URL per block; the existing singleton catalog
  widget's richer multi-camera tray/carousel config stays available
  there unchanged) and News (a single RSS feed URL per block; the
  existing singleton catalog widget's own global
  ``default_news_url``/``news_scroll_after`` settings stay available
  there unchanged).

- Simplified every repeatable widget's quick-add popup (iFrame/
  Calendar/Public transport/Timegraph/TV Guide/Camera/News): the
  reference/block name no longer needs to be typed and validated by
  hand. It's now auto-generated (``iframe_1``, ``iframe_2``, ...) via
  a shared ``_nextSpecialReference()`` prefix table in
  js/deviceeditor.js, the same convention LMS's popup already used -
  removing the manual name field, its uniqueness check, and the
  corresponding invalid-name translations from each popup.

* **Code**

- Camera is dispatched via an explicit ``type: 'camera'`` (like
  Group/LMS/Timegraph); News is dispatched via a truthy ``feed``
  (like iFrame/Calendar/Public transport/TV Guide). Both are wired
  through js/deviceeditor.js (openCamera/openNews and their quick-add
  popups), js/layouteditor.js, js/widgeteditor.js,
  js/saveblocks.php and js/configwriter.php, following the same
  pattern as the other five repeatable widgets. Verified with the
  full node --test suite and Prettier's format check; live browser
  verification of the Screen Editor flow was not possible in this
  environment (no Domoticz/Docker stack available).

v3.45.7 (25-8-2026)
-------------------

* **Enhancements**

- Reworked Device Rules Automation to a v2 schema that groups one
  trigger with two independent, simultaneously-selectable actions
  instead of a single mutually-exclusive action: CSS styling applied
  to the current device (as before), and a new "Set text" action that
  writes separate "text when true"/"text when false" values onto a
  different, selected target device's title via Dashticz.setBlock.
  The normaliser still accepts previously saved flat
  action/target/className and action/target/textOn/textOff records,
  so existing automation keeps working unchanged.

- Added a new "Floating banner" styling option (alongside the
  existing background/border/text combinations), matching the
  hand-written custom.css pattern for full-screen alert banners - a
  visibility toggle plus a :before with static content, background,
  border, border-radius, centered fixed position and z-index.
  Per-rule fields are banner text (baked into the CSS content: value
  at save time, validated client- and server-side to reject
  quote/backslash characters since it's written verbatim into a CSS
  string), distance from top in px (so multiple banners can stack
  without overlapping), and font size, with width left automatic so
  the banner fits any length of text.

- Text actions now write to a target device's data/value field
  instead of its title, matching how the block itself renders device
  data. Disabled master rules no longer generate any CSS. When
  several devices' text actions target the same device, each is
  tracked by its own source key/label/rule index instead of
  colliding, so they render as independent lines that stay correct
  regardless of processing order.

* **Code**

- Verified with the full node --test suite (173 tests) and Prettier's
  format check.

- Fixed a Prettier formatting mismatch in ``css/creative.css`` and
  ``js/devicerules.js`` (no functional change) that was failing CI's
  ``format:check`` job on Node 20/22/24.

v3.45.6 (24-8-2026)
-------------------

* **Enhancements**

- Extended #195's icon-button conversion (previously Device Config
  only) to every other place Icon/Updated/Title/Data switches
  appeared: the Screen Editor's five quick-add popups (Custom device,
  Multi Device, Group, HTML Block, LMS) and Widget Config's own
  Icon/Title row. Both now use the same click-to-toggle icon-button
  look and behavior as Device Config's row, instead of native
  checkboxes. button.js's injected Background toggle matches whichever
  row it lands in.

- Extended #195 to the Slide button quick-add popup too - the one
  place it was still missing entirely. Icon was previously shown
  unconditionally with no toggle at all, and its "No background"
  checkbox was a lone switch with no Display options row around it.
  Both are now icon buttons in a proper Display options row, matching
  every other popup, positioned at the top of the popup body like
  every other popup's row too (it had briefly landed after the
  Name/Key/Title/Screen fields instead).

- The Slider visual mode (next to Icon/Dial/Bar in Device Config) is
  now available for Dimmer devices too, not just Blinds Percentage -
  previously the button stayed disabled for a Dimmer and had no
  working renderer behind it even if forced (#197). It shows On/Off
  labels and no Stop button (a dimmer has no motor to stop), and its
  vertical slider runs bottom-to-top - 0% Off at the bottom, 100% On
  at the top - matching a physical dimmer/volume slider, unlike
  Blinds' top-to-bottom Open/Closed convention.

* **Fixes**

- Fixed a block's icon rendering visibly larger than every other
  block's icon under the Modern Dark/Liquid Glass themes when the
  block has no ``refresh()`` of its own to later repaint it through
  ``iconORimage()`` (which always adds the ``icon`` class).
  ``getColIcon()`` (``js/dashticz.js``), the one-time initial-render
  path every block goes through, was missing that class - its own
  image branch right below it already had it - so a block that never
  gets repainted (for example an HTML block with a custom icon)
  permanently rendered at each theme's unscoped default size instead
  of matching its ``.col-icon .icon`` size variable.

- Fixed the Screen Editor quick-add popups' (Custom device, Multi
  Device, Group, HTML Block, LMS) Icon/Updated/Title row rendering
  centered instead of left-aligned like Device Config's own row.
  Also left-aligned Device Config's own Icon/Data/Updated/Title/
  Background group specifically, so it now sits at the left edge with
  Dial/Bar/Slider pinned to the right, matching #195's original
  mockup.

- Fixed "Display options" showing in English regardless of the active
  language, in Device Config and every quick-add popup - the
  translation key only ever existed for Widget Config's own copy of
  this heading, never for Device Config's. Added it to the three
  language files that already translate Widget Config's copy (English,
  French, Dutch).

- Fixed the Bar visual mode showing "OPEN"/"DICHT" (Open/Closed)
  segment labels for Dimmer devices instead of On/Off - it worked
  correctly for sunscreens/blinds, but a Dimmer's own SwitchType was
  never checked (#197).

- Fixed a Dimmer's Slider up/down buttons still looking like Blinds'
  matched pair of green move-actions, which doesn't read as an On/Off
  toggle for a lamp. The down (Off) button is now colored red to
  contrast with the up (On) button's green, like a switch's own
  on/off colors (#197). Blinds' own up/down buttons are unchanged.

- Fixed those same buttons still using chevron-up/chevron-down icons,
  which read as a physical move action rather than On/Off. A Dimmer's
  Slider buttons now use toggle-on/toggle-off icons instead (#197);
  Blinds keep their chevrons unchanged.

* **Code**

- Removed the now fully unused ``.de-config-options`` switch-grid CSS
  (and its ``-three``/``-four``/``-five`` column-count modifiers) and
  the ``.we-block-option.form-check-input`` switch-sizing rule, since
  nothing renders that markup anymore; folded the surviving switches
  (``#hb-device-border``, ``.we-widget-field``, ``#we-cfg-ascending``,
  ``.de-switch``, ``.de-lms-switch``) into the shared blue-switch color
  rule on their own.

v3.45.5 (23-8-2026)
-------------------

* **Enhancements**

- The Layout Editor's per-tile **-** (remove) button now asks
  "Remove this tile from the layout?" before deleting a block or
  widget, for every block type and widget the button appears on.
  Uses the same ``window.confirm()`` pattern already used for screen
  deletion and Wizard grid conversion.

- Device Config's Data/Updated/Title/No background switches are now
  icon buttons, matching the look of the existing Icon/Dial/Bar/Slider
  visual-mode picker (#195). Icon moved out of that mutually-exclusive
  Dial/Bar/Slider group into its own independent toggle: Icon, Data,
  Updated, Title and Background now sit together as one row of
  bordered icon buttons, beside the still mutually-exclusive Dial/Bar/
  Slider group, both under the same *Display options* heading. Every
  device now gets an Icon toggle (previously only Group/HTML/LMS/
  Separator blocks did, and dial-capable devices only got it as one of
  the exclusive modes), and toggling it no longer depends on which
  Dial/Bar/Slider mode, if any, is selected. Widget Config keeps its
  original switch-based layout, unchanged.

* **Fixes**

- Fixed the Sunrise/Sunset widget showing a real, clickable scrollbar
  instead of clipping its content on a grid row too short for its
  icon/title header plus the sunrise/sunset line. ``.sunriseholder``
  only had ``min-height: 100%`` (a floor, not a ceiling), unlike every
  sibling grid-aware block (``.frame``, ``.waqi``, ``.log``,
  ``.basicclock``, ``.stationclock``, ``.flipclock``, ``.haymanclock``,
  ``.map``, ``.trash``), which already clamp to ``height: 100%`` plus
  ``overflow: hidden``. It now gets the same treatment.

- Fixed the Layout Editor showing a Group block's
  (``js/components/group.js``, ``type: 'group'``) settings control as
  a plain drag icon instead of the normal configuration cog, so its
  config popup never opened. ``_resolveBlock()`` only recognized
  separator/HTML/LMS/widget/idx-based-device blocks, so a group block
  (which has no numeric ``idx``) fell through to the untyped ``grid``
  fallback kind with no config affordance - the same fix shape as
  #168's HTML block cog icon.

- Fixed a block's configured custom icon (for example a Group block's
  default ``fas fa-object-group``) silently rendering as a blank or
  broken image instead of the icon, whenever the block's ``image``
  had also been reset to ``''`` by ``getBlockConfig()``.
  ``iconORimage()`` (``js/blocks.js``) checked
  ``typeof block['image'] !== 'undefined'`` rather than its
  truthiness, so the defined-but-empty ``''`` image always won over a
  real configured icon, since it is checked after the icon check.

* **Code**

- Updated ``dayjs`` (1.11.21 to 1.11.23) and ``sass`` (1.101.0 to
  1.103.1) to their latest patch releases, per the technical audit's
  dependency-update recommendation. Verified with a clean ``npm ci``,
  a production build (no new Sass deprecation warnings, entrypoint
  size unchanged within budget), the full ``node --test`` suite,
  Prettier's format check, and the Playwright suite.

v3.45.4 (22-8-2026)
-------------------

* **Enhancements**

- Added a new **Needle** visual mode for Blinds Percentage/Blinds
  Inverted Percentage devices, selectable in the Device Config popup's
  visual-mode selector alongside the existing Icon/Dial/Bar options
  (now Icon/Dial/Bar/Needle, ``block.needle`` in CONFIG.js). It renders
  as a continuous vertical slider - a title, a compact OPEN button
  above the slider, the slider itself (a wide track with a green
  gradient fill up to a small round handle, a clickable/typeable
  percentage readout beside it, and a clickable tick scale down its
  left edge), then DICHT (and STOP, unless ``hide_stop`` is set) below
  it - implemented as a new ``renderBlindsSliderBlock()`` in
  ``js/switches.js``.

- This is purely additive: Icon mode's own classic thin percentage bar
  (``getBlindsBlock()``'s ``withPercentage`` branch) is completely
  unchanged from its original implementation, and the separate Dial
  widget's existing Dial/Bar modes (``js/components/dial.js``) are
  untouched.

- Needle's scale tick count reads the same ``barsteps`` config field
  (default 10) the Bar dial subtype already exposes as its **Steps**
  field in the Device Config popup - that field is now shown for
  either mode. Clicking a tick, or the live percentage readout itself,
  jumps straight to that value (typing an exact number is also
  supported); dragging the handle works as expected.

- The block escapes the classic 85px default block height (the same
  way ``multi_line`` blocks like graphs already do) while still
  properly shrinking/growing with a grid screen's own row-driven
  height, so resizing the tile in the Layout Editor works as expected.

- Handled Domoticz's inverted blinds percentage scale (0% fully open
  instead of 100%) for Needle mode: auto-detected from the device's
  SwitchType (the same "Inverted" check already used for the
  OPEN/DICHT command direction), so the green fill and the OPEN/DICHT
  command direction both flip together for those devices with no
  configuration needed. A new **Inverse** switch in the Device Config
  popup (shown only in Needle mode, pre-checked to match the
  auto-detected value) can override it for the rare device that
  doesn't expose this correctly through Domoticz.

* **Fixes**

- OPEN/DICHT were unexpectedly taller than STOP because their chevron
  icon inherited the theme's blanket ``.fas { font-size: 30px }`` rule
  (the codebase's own ``.fa-small`` opt-out still resolves to 20px,
  itself too big here), overriding the button's own 8px text size and
  dragging its height back up regardless of padding; fixed, and
  OPEN/DICHT now have an explicit height that's exactly twice STOP's,
  ``!important`` so the ratio holds regardless of any other rule's
  specificity. STOP also gets a light red background/border to set it
  apart from OPEN/DICHT.

- Shrunk the slider handle further (20px to 16px) and made its
  width/height ``!important`` so it can never end up non-square. jQuery
  UI positions the handle by its *bottom edge*, not its center, while
  the tick labels and value bubble both center on their percentage via
  ``translateY(-50%)`` - so without correction the handle visually sat
  about half its own height too high, not matching the tick/bubble it
  was next to. Restored a negative ``margin-bottom`` sized to half the
  handle's height so its center lands on the same percentage the
  ticks/bubble do (an earlier pass in this same release had zeroed this
  out, mistaking jQuery UI's own equivalent default compensation -
  ``.ui-slider-vertical .ui-slider-handle``'s ``margin-bottom: -.6em`` -
  for an unwanted quirk rather than the same fix, sized for the
  theme's own default handle).

- Selecting Needle and saving didn't actually switch to it: the classic
  bar kept showing instead, and the Needle button lost its highlighted
  state on reopening the Device Config popup.
  ``saveblocks.php``/``configwriter.php`` only recognize a fixed set of
  top-level device properties (unlike Dial/Bar's existing
  ``type: 'dial'``), so a plain ``needle: true`` on the saved entry was
  silently dropped - the same way Bar's own ``subtype: 'bar'`` and
  ``barsteps`` already have to ride through ``custom_fields`` instead.
  ``needle`` now does the same, and the popup also hydrates
  ``options.needle`` from the live config when reopening.

- The slider is now correctly given jQuery UI's ``orientation:
  'vertical'`` and ``range: 'min'`` options, so the handle position,
  drag direction and gradient fill are all actually value-driven,
  rather than only looking that way via CSS - without ``orientation``,
  the handle stayed visually static and dragging mapped vertical mouse
  movement almost randomly to a value; without ``range``, jQuery UI
  never even created the ``.ui-slider-range`` element the gradient
  fill CSS targets.

- Clicking a scale tick or typing an exact value each used to send
  every command twice, or (when typing) re-open the edit input instead
  of committing cleanly - both were re-entrancy bugs where
  programmatically setting the slider's value, or removing a focused
  input from the DOM, re-triggered the same handler a second time
  while the first call was still on the stack.

- The track, range and handle colors are now ``!important``, so
  jQuery UI's own bundled default theme CSS (which styles the same
  generic ``.ui-slider``/``.ui-widget-header`` classes, e.g. with
  blue) can no longer visually override them.

- Fixed the scale reading -1% for a fully-closed normal device and
  101% for a fully-open inverted one. The slider's ``min`` was
  hardcoded to 1 instead of 0, so the percent-space math behind the
  tick labels, the value bubble and the click-to-type input landed
  just past 0%/100% for a raw Level of 0. ``min`` is now 0, the
  device's real Level range - the same range the Bar dial subtype
  (``js/components/dial.js``) already uses.

- Reverted an earlier misstep from this same release: the tick
  labels/bubble/typed value had briefly been made to flip their
  printed number for an inverted device (0% at the top, 100% at the
  bottom). The Bar dial subtype never does this - it always shows the
  device's raw, unconverted Level regardless of an inverted
  SwitchType - and that plain behavior is what's wanted here too. An
  inverted SwitchType now only changes which direction the OPEN/DICHT
  buttons move the blind, exactly as the classic bar has always
  treated it.

- Checking the Bar dial subtype's actual template
  (``tpl/dialbar.tpl``) and CSS showed its segments are always laid
  out top-to-bottom as 0%, then increasing to 100% - a plain flex
  column with no reversal - for every device, not only inverted ones.
  Needle's scale now matches that same fixed layout (0% at the top,
  100% at the bottom), the opposite of a plain vertical slider's own
  min-at-bottom/max-at-top convention. jQuery UI has no built-in option
  to flip a vertical slider, so every value handed to or read from the
  widget is now mirrored around the midpoint of its 0-100 range before
  reaching it and un-mirrored on the way back out, while every
  displayed number (tick labels, the value bubble, the click-to-type
  input) stays in plain raw-value space throughout - a tick's printed
  label always matches the raw value it jumps to when clicked. The
  gradient fill direction (``range: 'max'`` instead of ``'min'``) was
  adjusted to match, keeping transparent-at-0%/filled-at-100%
  consistent with the new physical layout.

- Shrunk OPEN/DICHT's chevron icon to half its previous size (9px to
  4.5px).

- Found the actual cause behind two bugs that kept reappearing:
  the handle looking stuck near the middle of the track no matter the
  device's value, and the chevron staying oversized despite the fix
  above. The Modern Dark, Liquid Glass Blue and Liquid Glass Grey
  themes each carry their own theme-wide ``.fas.fa-chevron-up,
  .fas.fa-chevron-down { font-size: 40px !important; }`` and
  ``.ui-slider-handle { top: 50% !important; margin-top: -20px
  !important; width: 20px !important; height: 40px !important;
  border-radius: 14px !important; ... }``, written for the horizontal
  dimmer slider's own up/down buttons and handle. Needle's chevron
  rule had no ``!important``, so the theme's won outright regardless
  of its higher selector specificity; Needle's handle rule never
  touched ``top``/``margin-top`` at all, so the theme's ``top: 50%``
  applied uncontested - and once ``top``, ``height`` and jQuery UI's
  own dynamic ``bottom: value%`` are all specified on the same
  absolutely-positioned element, the box is over-constrained and
  ``bottom`` is dropped entirely in favor of ``top``, pinning the
  handle to the track's vertical center regardless of the actual
  value. Needle's chevron rule now carries ``!important`` (its higher
  specificity then correctly wins the tie); its handle rule now resets
  ``top``/``margin-top`` to ``auto``/``0`` with ``!important``, handing
  vertical positioning back to jQuery UI's own ``bottom`` entirely, and
  ``border-radius`` also gained ``!important`` so the theme can no
  longer square off the handle's shape. Reproduced by loading a theme
  stylesheet alongside creative.css in a test render - something
  earlier verification in this release had not done - and confirmed
  fixed for all three themes.

- OPEN/DICHT's chevron is now exactly as tall as its own surrounding
  text (``font-size: inherit``, instead of a hardcoded pixel value).

- Fixed the round slider handle visually poking out above/below the
  slider track's own background at the 0%/100% extremes. The handle
  can overhang up to half its own height past the track's logical
  0%/100% edge - needed so its center still lands exactly on the
  value's position, matching the ticks/bubble - but the track's own
  visible background previously stopped exactly at that edge, cutting
  the handle off there. The track element's own box (what jQuery UI
  and this file's own tick/bubble math measure 0%-100% against) is now
  left completely alone and made transparent/borderless, with its
  actual visible background moved onto a ``::before`` pseudo-element
  sized 8px (half the handle's 16px) taller at both ends, so the
  handle now always renders fully inside the visible track.

- Adjusted OPEN/DICHT/STOP's heights: STOP is 5px taller (20px to
  25px) and OPEN/DICHT are 5px shorter (40px to 35px).

- The tick in the 0%-100% scale closest to the slider's current value
  is now highlighted (the same green the value bubble used to use), so
  the current position stays visible in the list of percentages.

- Removed the value bubble entirely (and, with it, the click-to-type-
  an-exact-value input it offered), leaving the highlighted tick as
  the slider's only on-track indicator of the current reading - also
  made that tick's label bold, not just colored, so it still stands
  out on its own now that it's the sole indicator.

- Doubled the slider track's width (30px to 60px).

- Fixed the gradient fill leaving a visibly empty sliver at the top of
  the track's background, and, symmetrically, the bottom, instead of
  reaching all the way to its edges. The track's visible background is
  drawn 8px taller at each end than the coordinate box jQuery UI
  positions everything against, reserving room for the round handle's
  own overhang there - but the gradient fill (``.ui-slider-range``) is
  a jQuery UI-managed element sized purely as a percentage of that
  *unextended* box, so it always stopped 8px short of the
  background's actual top, and, for the same reason, never reached
  down to the handle's own bottom edge at high values either. The
  fill's anchored top edge is now shifted up 8px to match; its height
  is topped up by 16px on every value change so its bottom edge always
  reaches exactly to the handle's own visible bottom edge, at every
  value - not only the 0%/100% extremes.

- Moved OPEN/STOP/DICHT off their own row above/below the slider and
  onto a column beside it instead - OPEN top, STOP middle, DICHT
  bottom, all within the slider's own height (a plain flex column
  with ``justify-content: space-between``, stretched to match the
  slider via the new row container's ``align-items: stretch``) -
  freeing up the vertical room they used to take for the slider and
  its percentage scale instead. The buttons are now small round
  icon-only buttons (OPEN/DICHT's existing chevrons, plus a new
  ``fa-stop-circle`` icon for STOP, the same icon already used for a
  media player's own Stop button elsewhere in this codebase) - their
  OPEN/DICHT/STOP text is gone from the visible button entirely, kept
  only as an ``aria-label`` for screen readers.

- Moved the button column closer to the slider (10px gap to 5px) and
  made the buttons themselves 2px bigger (30px to 32px).

- Shrunk each tick's dash line by half (20px to 10px) and moved its
  percentage label in to match, keeping the same small gap between
  them instead of leaving a floating space where the dash used to
  reach.

- Moved the button column right up against the slider (5px gap to
  1px).

- Gave DICHT the same green colors as OPEN, instead of its own plain
  grey.

- Fixed the percentage scale's ticks (and the track itself) being
  able to render partly outside a narrower block, and the gap to the
  button column still looking large even at 1px. Both
  ``.slider-scale`` (the ticks) and ``.slider`` (the track) used to
  center themselves independently within ``.blinds-slider-wrap`` via
  ``position: absolute`` plus a fixed negative ``margin-left`` each -
  correct only for the exact wrap width those margins were tuned
  against, so a narrower block (or the track's own width changing, see
  below) could push the ticks partly outside the visible block, and a
  wide wrap left a lot of empty, un-styled space between the visible
  track and the button column that the wrap's own tiny gap never
  accounted for. Both are now plain flex children of
  ``.blinds-slider-wrap`` (now itself a flex row) instead, always
  staying inside it; ``justify-content: flex-end`` keeps the
  scale+track group hugging the button column with no leftover space
  in between, at any width. The track's own width is no longer a
  fixed 60px either - it now flexes with how much room the block
  actually has, so a narrow block shrinks it instead of overflowing or
  clipping.

- Removed the track width's own upper cap (previously 60px) - it had
  only ever shrunk along with a narrower block, not grown along with
  a wider one, since ``.slider-scale`` (the only other item sharing
  the row) never grows, so all of the wrap's own extra width was
  going unused instead of into the track. A 30px floor is kept so it
  never disappears on a very narrow block.

- Nudged the button column's gap to the slider from 1px to 3px.

- Made the percentage scale's tick labels 2 sizes bigger, converting
  ``font-size`` from a relative ``0.85em`` (9.35px computed, against
  an 11px inherited base) to a flat 11px.

- Renamed the Needle visual-mode button in the Device Config popup to
  Slider (``lang/*.json``'s ``dial_needle``, and its mention in
  ``dial_barsteps_help``) - the internal mode/property name
  (``block.needle``) is unchanged, only the label shown to the user.

- Fixed the Inverse switch (Device Config popup, Slider mode)
  rendering noticeably smaller than the Data/Update switches next to
  it - it fell outside ``.de-config-options``, the container the
  Data/Update switches' own bigger size (38x20px instead of
  Bootstrap's default) is scoped to. Rather than adding yet another
  one-off selector to that already-long list (``css/creative.css``
  already lists five: ``.de-config-options``, ``#hb-device-border``,
  ``.we-widget-field``, ``#we-cfg-ascending``, ``.we-block-option``,
  ``.de-lms-switch``), added a new shared ``.de-switch`` class
  carrying the same size/color and applied it to the Inverse checkbox
  - any future standalone Device Config switch can just add this
  class instead of needing its own new CSS rule.

v3.45.3 (21-8-2026)
-------------------

* **Enhancements**

- The Modern Dark, Liquid Glass Blue and Liquid Glass Grey themes' icon
  and image size (previously a hardcoded 35px) is now configurable from
  the settings menu, in a new **Icon size** section next to the existing
  **Font size** fields on the Theme tab, with separate **Icon** and
  **Image** fields. It's backed by two new CSS variables - ``--icon-font-size``
  (the FontAwesome icon column, ``.col-icon .icon``) and
  ``--icon-image-size`` (actual ``<img>`` icons) - since a device's custom
  image and a widget's FontAwesome icon are unrelated and were previously
  forced to the same size. Both are wired into the same CSS-variable
  settings panel, save endpoint and ``custom.css`` override mechanism the
  Colors and Font size sections already use.

- The Font size and new Icon size fields now use a compact 2-column
  layout, matching the Colors section, instead of a full-width
  single-column row with the same 40-character-wide input as every other
  setting - far more than a short pixel value like ``18`` needs.

- The Font size and Icon size fields now take a bare number with a fixed
  "px" shown next to the field, instead of free text requiring e.g.
  ``18px`` to be typed - these variables are always a pixel size, so
  there was never a reason to type or accept a unit.

- The Theme tab's background-image preview swatch and the active custom
  stylesheet notice now sit beside their **Choose background image** /
  **Path/URL** fields instead of stacking underneath them. The notice was
  also sizing to its own content by default, wrapping its text across 4
  short lines - it now has a 260px minimum width and grows to fill the
  row, wrapping across 2 lines instead.

- The free-positioned grid layout's ``gridColumns`` (default ``24``) and
  ``rowHeight`` (default ``20`` px) can now be set dashboard-wide from
  Settings > **Weergave** (screen), instead of only per-screen in
  ``CONFIG.js``. Any ``layout: 'grid'`` screen that doesn't set its own
  ``gridColumns``/``rowHeight`` falls back to these settings before the
  hardcoded default, so leaving both untouched keeps every existing
  install's grid screens exactly as they were. The Layout/Device/Widget
  editors' save flows only pin an explicit ``gridColumns``/``rowHeight``
  onto a screen when it actually diverges from this dashboard-wide
  default (a genuine per-screen customization) - a plain save otherwise
  keeps that screen following the setting, and it no longer gets frozen
  to whatever was in effect the first time the screen was ever saved.
  Changing the setting itself also clears any existing per-screen
  override for that same property on every screen at once, so an
  install with grid screens saved before this existed - which all had
  an explicit value pinned - isn't stuck manually editing ``CONFIG.js``
  to let the dashboard-wide setting reach them.

* **Fixes**

- Fixed ``CONFIG.js`` accumulating a growing run of blank lines between
  editor-managed sections (screens, grid layouts, widgets) every time one
  was resaved. ``configwriter_remove_section()`` spliced the raw text
  before the removed section straight onto the raw text after it, but
  both sides already carried their own leading blank line from
  ``configwriter_wrap_section()`` - since a section is always removed and
  re-appended on every save, each save stacked another blank line onto
  the same spot, compounding without bound. It now trims the whitespace
  on both sides of the cut and rejoins with exactly one blank line.

- Fixed settings saved from the Settings UI always jumping to the end of
  the ``config["key"] = value;`` block, scattering an edited setting away
  from the related settings it was originally grouped near.
  ``configwriter_upsert_root_config_settings()`` now updates an existing
  single-line setting in place; only genuinely new keys get appended.

- Centered a Selector Switch device's option buttons
  (``.btn-group.selector-buttons``, e.g. Open/Half/Dicht) horizontally
  within its block on the Modern Dark, Liquid Glass Blue and Liquid Glass
  Grey themes, instead of hugging the right edge - Bootstrap's
  ``.btn-group`` is an inline-flex element, so it inherited its position
  from ``.mh``'s ``text-align: right``.

- Vertically centered a Selector Switch's option buttons/dropdown below
  the title, and gave the ``SelectorStyle`` ``1`` dropdown (e.g.
  Husqvarna, Lyrion) the same full-width treatment the buttons already
  got - previously the plain ``<select>`` was sized to its own content
  and left, right-aligned like the buttons used to be.

- Moved that same Selector Switch buttons/dropdown 5px above dead-center,
  shrinking the gap to the title above by 5px (and growing the gap below
  by the same amount).

- Fixed unreadable white text on the Device Config popup's **Icon** /
  **Dial** / **Bar** display-mode buttons when selected - Bootstrap's
  default active-button text color assumes the usual solid dark
  background, but this component's selected background is a light mint
  green instead. The selected button's label now uses the same accent
  blue as its icon.

- Shifted a section title block's (``type: 'blocktitle'``, e.g.
  "Lichtschakelaars") title text 10px to the right of its icon, on the
  Modern Dark, Liquid Glass Blue and Liquid Glass Grey themes.

- Fixed editing a device's config from inside the Layout Editor, clicking
  OK, then editing a *different* device and clicking OK, silently
  reverting the first device's change - only the most-recently-edited
  device's edit actually persisted. Each confirmed change there is saved
  immediately, resending every currently-placed device's definition, but
  the in-memory device state was always rebuilt from ``blocks``/
  ``columns`` on every popup open - and those client-side globals are
  never patched after a save, only the server's ``CONFIG.js`` is - so the
  second edit's save resent the first device using its stale pre-edit
  data, reverting it server-side. Opening a device's config from the
  Layout Editor now keeps already-known device/special state across
  repeated edits in the same session instead of re-deriving it from those
  stale globals.

- Fixed finger-swipe screen navigation silently doing nothing on narrow
  (phone-width) touch devices when **Enable Swiper** was set to ``1``.
  Per its own settings help text, ``1`` means "Enable on narrow screens",
  but ``buildSwipingScrolling()`` tested the opposite condition and only
  ever started Swiper on wide screens - with Swiper never created, the
  non-swiper screen-switching fallback has no touch/gesture handling at
  all, so a swipe had nothing listening for it.

- Fixed touch-swipe screen navigation not working at all on at least one
  real Android tablet, even with **Enable Swiper** left on its default
  value. Swiper was loaded via a separate lazily-fetched chunk
  (``window.loadSwiper()``); on that tablet, fetching the chunk at
  runtime silently failed, so Swiper never initialized and no touch
  handler was ever listening for a swipe, while the screen-switcher
  buttons and mouse drag - which don't depend on it - kept working.
  Swiper is now bundled directly into ``dist/bundle.js`` instead, with no
  separate runtime fetch to fail.

- Corrected the grid layout documentation (``docs/screens.rst``), which
  still listed ``rowHeight``'s default as the old value of ``40`` and used
  it in both example snippets. The code's actual default has been ``20``
  for a while, with an existing migration shim that treats an explicit
  ``rowHeight: 40`` on a screen as that legacy value and normalizes it to
  today's real default - so the example was liable to silently produce
  blocks half the intended height if copied as-is.

* **Removed**

- The **Media** tile in the settings menu (**switch_horizon**,
  **host_nzbget** and **hide_mediaplayer**) - it saw little use as a
  dedicated settings category. The config keys it edited are still fully
  functional for anyone who sets them directly in ``CONFIG.js``; only the
  settings-UI entry point was removed.

v3.45.2 (20-8-2026)
-------------------

* **Enhancements**

- Added a **Full-width image** toggle to the Add Button Wizard popup's
  Icon/Image picker (shown once a custom image is picked). Previously the
  picker only ever saved a chosen image into the small, fixed-size icon
  field (``.col-icon``), with no way to reproduce a webcam/radar-style
  button that fills and scales with the block - reported as a missing
  ``btnimage`` parameter, distinct from ``image``. Checking the toggle
  saves the same picked image as ``btnimage`` instead, Dashticz's existing
  dedicated full-block-width image field, instead of leaving users with an
  oversized icon floating in an otherwise-empty block (#171).

- The Bar display mode's number of segments is now configurable via a new
  ``barsteps`` block parameter (default 10, e.g. ``barsteps: 5`` gives 5
  segments of 20% each plus the 0% segment) instead of always being fixed.
  Choosing **Bar** in the Device Config popup's Icon/Dial/Bar selector now
  reveals a **Steps** number field to set it directly, instead of having
  to add ``barsteps`` by hand via Custom fields. See :ref:`dialbar`.

- The selected option in the Device Config popup's Icon/Dial/Bar selector
  now uses the same light-green "added" look as a selected widget card in
  the Add items gallery, instead of a plain grey/orange outline - with a
  blue icon rather than one matching the border color, so the icon stays
  the one visual cue that changes per mode at a glance.

- Device, Multi Device and Custom device icons are now the same 45px width
  as every other block type placed on screen (Widget, Separator, Slide
  button, Group), instead of rendering 5px narrower at 40px. Widget,
  Separator, Slide button and Group already built their wrapper with the
  ``dt_block`` class that the wider ``.dt_block .col-icon`` rule targets;
  plain devices and Multi/Custom device value rows now get that class too.

* **Fixes**

- Fixed thermostat (and other) dial widgets still rendering off-centre on
  the Modern Dark, Liquid Glass Blue and Liquid Glass Grey themes. The
  earlier #177 fix only zeroed the padding on the dial's wrapper
  (``.transbg.dial``), but the themes' generic panel styling - padding,
  border, background and box-shadow, applied via a broad ``.transbg``
  selector - still applied to it, and could still shift the dial's
  square-face calculation off-centre. Dial components are now fully
  excluded from that themed panel styling (``.transbg:not(.dial)``), so
  they use the same plain, unthemed layout as the default theme, where the
  dial was already correctly centred (#177).

- Fixed a Full-width image (or any plain URL/popup) button always
  rendering with a permanent, bluish-tinted "active menu button"
  background, instead of matching every other block's default background,
  even on the default theme. Every button created via the Add Button
  Wizard carries a ``slide`` property (so it's still recognised as a
  button even without an image), which also always tagged it with the
  ``.slide``/``.slideN`` CSS classes ``js/main.js`` uses to highlight
  whichever button targets the currently active screen - so it permanently
  looked "selected". Buttons whose real action is a URL/popup (``newwindow``
  set) no longer get those classes, since they never actually navigate via
  slide; genuine slide/menu buttons keep highlighting correctly (#171).

- Fixed the Bar subtype (#182) losing its themed panel background, border
  and shadow on Modern Dark, Liquid Glass Blue and Liquid Glass Grey,
  instead of matching every other block like it should. The #177 fix
  above excluded every ``.dial`` element from that panel styling to fix
  the circular dial's centering, but Bar is a vertical rectangle that
  never shared that centering problem - ``js/components/dial.js``'s
  ``_dialFitSize()`` already measures Bar's content box directly rather
  than the padding-sensitive ``outerWidth``/``outerHeight`` measurement
  the circular dial relies on. Bar now gets the same themed panel every
  other block has, targeted via the ``.dialbar`` class ``dial.js``
  already adds to its parent element to tell it apart from the circular
  dial (#182).

- Fixed custom image icons (and inline icons like a thermostat dial's
  value-row icon) rendering far too large on the Modern Dark, Liquid Glass
  Blue and Liquid Glass Grey themes. Those themes' blanket
  ``.icon { font-size: 40px !important; }`` rule matched *any* element
  carrying the generic ``icon`` class, not just the intended main
  device/widget icon column, so unrelated inline icons elsewhere in the
  UI were blown up too. Their ``.col-icon img, .icon img`` rule also
  capped custom image icons at 65px - more than double the 30px every
  other theme and block type uses - so a device's image icon rendered
  visibly larger than a Separator's or Widget's icon using that same
  file. The font-size rule is now scoped to ``.col-icon .icon`` and the
  image cap is now 30px, matching the default theme and the themes' own
  existing dimmer/blinds-slider carve-out.

- Unified image-icon sizing on the Modern Dark, Liquid Glass Blue and
  Liquid Glass Grey themes to 35px everywhere. The fix above still left
  two slightly different sizes in place - 30px for the general
  ``.col-icon``/``.icon`` image cap and the dimmer/blinds-slider
  carve-out, 34px for the Separator's dedicated
  ``.titlegroups .col-icon img.icon`` and ``.blocktitle img`` rules - so
  a device's image icon and a Separator's image icon using the same file
  still rendered at two different sizes. All four rules now use 35px.

- Fixed screen navigation - both swiping and tapping a slide button -
  being unreliable on tablets while working fine on a PC. A touchscreen
  tap almost always drifts a few pixels, unlike a precise mouse click,
  and Swiper's default ``threshold`` (5px) misreads that drift as an
  aborted swipe attempt; while a transition is still animating, Swiper's
  default ``preventClicksPropagation`` then stops that tap from ever
  reaching the block's click handler - invisible on desktop, where a
  mouse click rarely moves at all. ``js/main.js``'s ``startSwiper()`` now
  raises ``threshold`` to 10 and sets ``preventClicksPropagation: false``.

- Fixed ``js/loader.js``'s ``loadScript()`` (used for ``js/main.js``,
  ``js/functions.js`` and ``js/polyfills.js``) serving a stale cached copy
  of those files after any same-day edit, with no visible sign anything
  was wrong. It busted the cache on the static ``_DASHTICZ_VERSION`` build
  number, which is only bumped on a real ``dist/bundle.js`` rebuild, so a
  device that had already loaded the dashboard earlier that day (e.g. a
  tablet left on) kept serving its old cached ``js/main.js`` indefinitely -
  silently missing fixes such as the Swiper tuning above. It now busts on
  a per-page-load timestamp instead, matching how the theme CSS already
  cache-busts; ``dist/bundle.js`` itself is intentionally left on
  ``_DASHTICZ_VERSION``, since it's only rebuilt on a real release.

* **Code**

- Updated 4 ``tests/source.test.js`` assertions left stale by the Bar
  subtype work (#182), which moved the Dial checkbox into a shared
  Icon/Dial/Bar visual-mode selector without updating the tests pinning
  its previous single-checkbox shape. No production code changed - the
  tests now assert ``deviceeditor.js``'s actual current implementation
  instead of its old one.

- Updated 3 more ``tests/source.test.js`` assertions and 3
  ``tests/php-security.test.js`` assertions left stale by earlier work on
  the LMS "Now Playing" block's cover-artwork handling: a player-based
  artwork lookup and change-detection/retry state machine
  (``js/components/lms.js``), and a broader relative-artwork-path
  normalization on the backend (``vendor/dashticz/lms/index.php``). No
  production code changed - the tests now assert the actual current
  implementation instead of an earlier, simpler shape.

v3.45.1 (19-8-2026)
-------------------

* **Enhancements**

- Added a **Hide block when player is off** switch to the Lyrion Music
  Server Wizard popup (both the quick-add and edit popups). Enabled, the
  block shows nothing at all - no icon, no cover art placeholder, no text -
  instead of the usual "Player off" message while the player is powered
  down, so it can be combined with a block's own **No background** option
  to make it disappear entirely until the player turns back on. Only
  suppresses that specific "off" state; "Player unavailable" and "Nothing
  is playing" still show their own message as before. Sized and styled
  (via a new ``.de-lms-switch`` class) to match the other Wizard switches
  rather than falling back to a smaller, unstyled default.
- Added a new Dial ``subtype: 'bar'`` for Blinds Percentage / Blinds
  Inverted Percentage devices: renders them as a vertical 10-segment bar
  (0% at the bottom, 100% at the top) instead of the draggable dial.
  Tapping a segment sets the device directly to that segment's 10% level;
  segments up to the current level are shown in green, the rest in grey.
  The bar scales with its block's size, both height and width, and its
  title uses the same styling as every other device/widget title instead
  of a bar-specific size and color. A **Bar** switch in the Device Config
  popup (shown once **Dial** is enabled on a qualifying device) turns it
  on/off directly, instead of having to set ``subtype`` by hand via
  Custom fields. Ignored for any other dial-rendered device (Dimmers,
  plain Blinds without a percentage, Thermostats, ...). See
  :ref:`dialbar`.

* **Fixes**

- Fixed the **No background** checkbox in Device Config and Widget Config
  rendering smaller than, and separately positioned above, the other
  Display options switches (Icon/Data/Title) - it was injected as its own
  row outside the switch group and so fell back to Bootstrap's default
  switch styling instead of the project's larger, blue-styled switches.
  It now sits inside the same switch row as Icon/Data/Title and matches
  their size, color and spacing exactly.
- Fixed that same switch then landing alone on its own row below the others
  (Icon/Data/Updated/Dial/Title, or Icon/Updated/Title) once it matched
  their size - the row used a fixed 3/5-column grid sized for the original
  switches only, so the extra one always overflowed onto a row by itself.
  The row now always auto-fits exactly as many equal columns as there are
  visible switches on a single row, including when the Dial checkbox
  hides/shows Icon and Title.
- Fixed enabling **No background** leaving a soft colored glow behind the
  block on the Liquid Glass Blue/Grey themes instead of true transparency -
  those themes' backdrop-filter blur/saturate effect on every block was
  left untouched, so it kept sampling and intensifying whatever sits
  behind the now-transparent block. The backdrop-filter is now cleared
  along with the background (#170).

* **Code**

- Updated two ``tests/source.test.js`` assertions that had gone stale after
  an earlier, unrelated basicclock.js v4 sizing fix (#175): they still
  pinned its previous ``$block``-scaling/``titleHeight``+``stateMarginV``
  approach, which that fix had already replaced with scaling ``$state``
  only and a ``getBoundingClientRect()``-based measurement. No production
  code changed - the tests now assert basicclock.js's actual current
  behavior instead of its old one.

v3.45.0 (19-8-2026)
-------------------

* **Enhancements**

- Every Screen Editor quick-add popup (Custom device, Multi Device, Group,
  HTML Block, Slide button) now renders its Icon field with the same
  Icon/Image row Device Config and Widget Config already use, instead of a
  plain text input: a source dropdown to switch between a Font Awesome
  class and a custom image, and - once Image is selected - the same
  picker grid of files from ``img/custom/``. Multi Device and Slide button
  previously had no way to point at a custom image at all; picking one
  through Custom device, Group or HTML Block's old plain icon field would
  have silently saved the path as an ``icon`` value instead of an
  ``image`` one.
- Added the same **Display options** heading above the Icon/Update/Title
  checkboxes that Widget Config already has, on both every quick-add popup
  and Device Config, so the three popup families read as one consistent
  design instead of two of them being unlabelled.
- The Device Config popup title now shows the device's IDX in brackets
  after its name (e.g. ``Device Config — Power [43]``), covering plain
  devices, sub-devices, Domoticz groups/scenes and Custom/Multi/Group
  specials, so a device stays identifiable even when several rows share
  the same (possibly hand-edited) title. Specials with no IDX of their own
  (Separator, HTML Block, Slide button) omit the bracket.

* **Fixes**

- Fixed a Separator/title block configured with a custom image also
  rendering its old default divide icon next to it - the block-saving code
  fell back to a default icon whenever the Icon option was on, even when
  the user had switched to Image and had no icon value to fall back from.
  The renderer draws an icon and an image side by side rather than one
  replacing the other, so both showed up together.
- Right-aligned Slide button titles, in the Modern Dark and both Liquid
  Glass themes, so they read away from the button's icon/image instead of
  butting up against it. Also fixed a Slide button's custom image
  rendering smaller than every other device's image in these themes: an
  earlier size exception, meant to stop it overlapping the title, capped
  it well below the generic size regular device tiles use - now it
  matches other devices' image size, same as before that exception was
  added.
- Fixed the Layout Editor showing an HTML block's settings control as a
  generic drag icon instead of the normal configuration cog, so it could
  not be told apart from a plain move handle and never opened that
  block's own configuration - the Layout Editor never recognised HTML
  blocks as a configurable kind in the first place. Clicking the cog now
  opens that exact block's Device Config, same as any other special
  block, and works the same whether the block came from the Wizard or a
  hand-written CONFIG.js (#168).
- Fixed a Separator/title block with no ``icon`` property at all - as in a
  hand-written or pre-Wizard CONFIG.js - rendering the runtime's default
  divide icon instead of no icon. Wizard already writes an explicit empty
  ``icon: ''`` when its Icon option is turned off, and that already
  rendered correctly; the missing-property case now behaves the same way
  instead of silently falling back to a default. An explicitly configured
  icon is unaffected and keeps rendering as before (#169).

v3.44.3 (18-8-2026)
-------------------

* **Enhancements**

- The Layout Editor now stays open when switching between screens (the
  topbar's S/1/2/... buttons keep working while it is open). Previously
  the editor stayed bound to whichever screen was active when it was
  opened, so switching screens left the newly visible screen without any
  editing overlay underneath the still-open toolbar. Each screen now gets
  its own in-memory editing session, collected the first time it is
  visited; switching back to an already-visited screen restores its
  session so edits made on one screen never bleed into another, and Save
  persists every screen actually edited in that round - not just the one
  on display when Save was pressed.
- Adding a device, widget or separator from the topbar's "Add items" menu
  while the Layout Editor is open no longer closes the editor and reloads
  immediately, silently dropping whatever was still pending there (a
  removed tile, a resize, a move). The new tile is added as a pending,
  not-yet-saved placeholder - still fully draggable/resizable/removable -
  and only the Layout Editor's own Save button persists it, together with
  everything else pending; Cancel discards it. Custom device, Multi
  Device, Group, HTML Block and Slide button - kinds the Layout Editor
  can't yet represent as an editable tile - keep the previous
  save-and-reload behavior.

* **Fixes**

- Fixed a "Grid block is not declared and cannot be created" error when
  saving a newly added device, widget or separator on a grid screen: its
  save now declares the new block in the same request instead of only
  sending a grid position for something the config didn't know yet.

v3.44.2 (17-8-2026)
-------------------

* **Fixes**

- Fixed the Layout Editor's per-tile gear icon: configuring a device or
  separator directly from the grid (not via the add-item tile menu) built
  and silently surfaced the full Device Editor once its Device Config popup
  closed, instead of returning to the grid the user was actually editing -
  closing that unexpected Device Editor then exited the whole editing
  session. The gear icon's popup now saves the confirmed change by itself
  (``saveblocks.php`` with ``blocksOnly``) and simply closes, leaving the
  Layout Editor open and untouched underneath the whole time, the same way
  a widget tile's gear icon already worked.

v3.44.1 (17-8-2026)
-------------------

* **Enhancements**

- The Icon/Update/Title checkbox row on every Screen Editor quick-add popup
  (Custom device, Multi Device, Group, HTML Block) now sits at the top,
  right below the header, matching where the equivalent Icon/Data/Update/
  Dial/Title row already sits on the Device Config popup for an
  already-placed block. Custom device's popup also gained this row for the
  first time - Icon and Title were previously only settable as generic,
  easy-to-miss Field/Setting rows, and there was no way to hide the title
  at creation time at all.
- Every popup reachable from the Screen Editor's add-item tile menu (Custom
  device, Multi Device, Group, HTML Block, Slide button, Add device, and
  Widgets) now has a **Back** button to the left of Cancel/Close, matching
  the height of the buttons next to it, that returns to the tile menu
  instead of just closing.
- The wand/Screen Editor topbar icon has no function once the Screen Editor
  is already active (clicking it again does nothing); it's now hidden in
  favor of the **+** add-item icon in that same topbar slot while editing,
  and swaps back once editing closes.

v3.44.0 (17-8-2026)
-------------------

* **Enhancements**

- Added **Group** and **HTML Block** to the Screen Editor's add-item menu,
  built the same way as **Multi Device**: a dedicated popup for creating one,
  and afterwards a regular, fully configurable entry in the Device Editor
  list (draggable, resizable, removable, with its own Device Config gear
  icon). Group wraps ``js/components/group.js`` (a client-side group/scene
  aggregate with instant status updates and a longpress popup - not the
  plain Domoticz Group/Scene device already offered by Add device); HTML
  Block wraps ``js/components/html.js`` (a static ``custom/*.html`` snippet).
  Neither offers a Dial option, since it doesn't apply to either block type.
- Multi Device's own popup, and the new Group/HTML Block popups, now expose
  Icon, Update and Title checkboxes directly in their own top section -
  matching the Icon/Data/Update/Dial/Title options every already-placed
  block gets from Device Config - instead of Multi Device silently hard
  coding a fixed icon and title visibility with no way to change either
  before saving.

v3.43.5 (16-8-2026)
-------------------

* **Fixes**

- Fixed the Hayman clock rendering disproportionately large compared to the
  other three clock types: its face is mostly whitespace around a thin
  digit/label glyph, so fitting it to the full available block space the
  same way looked oversized. Its computed size is now halved on top of the
  usual fit-to-block/Scale calculation.
- Fixed the ``:`` separator dots sitting too high above the digits: they
  were vertically centered on the whole column (digit + label underneath),
  which pulls the center down away from the digit itself. Repositioned
  lower to align with the digit.

v3.43.4 (16-8-2026)
-------------------

* **Fixes**

- Fixed the Flip clock leaving a lot of empty space below the digits: it
  was sized to fit inside a square (``min(availW, availH)``), badly
  under-using the available width for a clock face that is much wider than
  it is tall. Its size is now computed analytically from flipclock.css's
  own fixed per-``em`` multipliers, filling the block correctly.
- Fixed the Flip clock overflowing past its block's right edge: the block's
  own width also included the fixed-width icon column next to the clock,
  which is now excluded from the available-width calculation.
- Fixed the Hayman clock's ``:`` separator dots being inconsistently
  positioned between columns (most noticeable next to the wider day-label
  column): they were positioned as a percentage of each column's own
  (variable) width, and are now positioned in ``em`` instead, consistent
  regardless of a column's width.
- Fixed the Miniclock's text (weekday/date/time) never getting bigger or
  smaller when its block is resized - it now fits and live-resizes the
  same way the four dedicated clock widgets do, including overriding the
  theme's ``!important`` font-size/height rules. The fixed-height topbar
  Miniclock is unaffected.

v3.43.3 (16-8-2026)
-------------------

* **Fixes**

- Fixed the Basic clock leaving large unused margins on a wide/short block:
  it was sized to fit inside a square (``min(availW, availH)``), instead of
  actually measuring the rendered text and filling both the width and
  height of the block.
- All four clock types (Basic, Station, Flip, Hayman) now keep resizing
  live while dragging a block in the Grid Layout Editor, instead of only
  picking up the new size after a save/reload - the same
  ``ResizeObserver``-based approach already used by the Dial widget.
- Fixed a runaway grow-remeasure-grow loop specific to grid screens: the
  clock components measured ``.dt_block``'s own box, which a grid item's
  automatic minimum size can inflate past its actual grid row (its
  ``height: 100%`` only *looks* fixed); each resize picked up that inflated
  height and grew it further. They now measure the outer, CSS-Grid-fixed
  mount point instead, same as Dial's ``_dialFitSize()``.
- Fixed the Flip clock not resizing at all when its block changed size.
- Fixed the Hayman clock rendering with an oversized, overlapping face
  (digits touching, the ':' separators hidden behind them) instead of
  scaling with the block.

v3.43.2 (16-8-2026)
-------------------

* **Enhancements**

- The Clock widget's Size (px) field has been removed; **Scale** is now the
  only sizing control. All four clock types (Basic, Station, Flip, Hayman)
  always fit their block automatically, and Scale is a relative factor on
  top of that (still capped to the available block space).
- Basic clock's 42px font-size cap, Flip clock's 3.5-7em size range, and
  Hayman clock's ``scale``-only (max 100%) container width are removed, so
  all four clock types now scale proportionally with their block instead of
  plateauing well before the block is filled.
- The Widget Config **Clock type** dropdown now shows a small preview image
  of the selected clock style.

* **Fixes**

- Hayman clock's visible width now follows the same computed size as its
  font, instead of only reacting to Scale (and never past 100%) while Size
  had no effect on the visible clock at all.

v3.43.1 (16-8-2026)
-------------------

* **Fixes**

- Changed the Separator/title block's default icon (``blocktitle``'s
  ``defaultCfg.icon``, the Device Editor's ``SEPARATOR_DEFAULT_ICON``, and
  its editor-list icon) and the Screen Editor add-menu's **Separator** tile
  icon from ``fa-heading`` to ``fa-divide``.

v3.43.0 (16-8-2026)
-------------------

* **Improvements**

- Cleaned up Widget Config and Global Settings by removing duplicate, unused
  and misleading controls while keeping legacy configuration keys compatible.
- Improved compact grid layouts with two-row Separators, consistently sized
  configuration controls and a Garbage widget without an unnecessary scrollbar.

* **Fixes**

- Fixed Dial configuration state and resizing behavior.
- Separator icons now have a visible default and remain hidden after the Icon
  option is unchecked and saved.

v3.42.10 (15-8-2026)
--------------------

* **Fixes**

- Restored full-size Dials in classic Bootstrap column layouts. Their
  content-driven, pre-render height is no longer treated as a fixed size;
  grid Dials still respect both dimensions of their assigned cell and now
  follow live Wizard/Layout Editor resizing in both directions.
- Device Config no longer shows the ineffective Icon and Title checkboxes for
  Dials. Existing values remain preserved when changing the device type.
- Existing iframe and Sunrise/Sunset blocks without an ``icon`` property keep
  their historic iconless appearance. Newly added Editor widgets retain the
  newer default icons by saving those icons explicitly in ``CONFIG.js``.
- Explicit custom/default icons remain supported for both widgets.

* **Code**

- Added Chromium regressions covering legacy column sizing/icon behavior and
  fixed grid-cell sizing with explicit icons.

v3.42.9 (15-8-2026)
-------------------

* **Fixes**

- Domoticz log messages are now escaped before they are rendered, preventing
  device, plugin or script log text from being interpreted as dashboard HTML.
- The Domoticz log widget now keeps one namespaced set of scroll listeners
  instead of adding another pair on every refresh.
- Fixed Group blocks using ``switchMode: 'toggleoff'`` sending an undefined
  command instead of an explicit ``On`` or ``Off`` command.

* **Code**

- Updated the Playwright, Prettier and Webpack patch/minor versions and patched
  the indirect ``fast-uri``, ``nanoid`` and ``postcss`` build
  dependencies. The npm security audit now reports no vulnerabilities.
- Removed unused ``@babel/node`` and ``style-loader`` build dependencies, and
  moved the optional jQuery migration diagnostics package to development-only
  dependencies.
- Webpack now removes stale generated chunks from ``dist`` before producing a
  new build, while retaining legacy font formats for custom CSS compatibility.
  Removed the obsolete unreferenced ``dist/475.js`` chunk and duplicate legacy
  ``packagelock.json`` file.

v3.42.8 (14-8-2026)
-------------------

* **Fixes**

- Fixed the **Settings** popup's Save button silently sending an empty
  payload to the server, so changing the theme (or any other setting) had
  no effect and the dashboard reverted to whatever was previously saved
  after the reload. A merge conflict resolution between two versions of
  ``saveSettings()`` left the code collecting changed values into a
  ``savePayload`` object, but still writing them onto the unrelated
  ``saveSettings`` function object instead — so the actual AJAX request
  body stayed ``{}``. All collected values (theme, CSS variable overrides,
  language, ``config_mode``, and every other setting) are now written to
  and read from the same object that is actually submitted.

v3.42.7 (14-8-2026)
-------------------

* **Fixes**

- The web UI's **Update** button now recognizes Git's "insufficient
  permission for adding an object to repository database .git/objects" /
  "failed to write object" errors (seen when ``.git/objects`` is owned by a
  different user than the web-server process, e.g. after a manual ``git``
  run as root) and shows the same concrete ``chown``/permission-fix hint as
  the existing "permission denied" and "dubious ownership" cases, instead of
  just the raw Git error.

v3.42.6 (14-8-2026)
-------------------

* **Enhancements**

- Added the **Liquid Glass Grey** and **Liquid Glass Blue** themes. Both are
  based on **Modern Dark** and keep its block rounding, spacing and block
  heights unchanged, but restyle blocks as frosted, translucent "liquid
  glass" panels — blurred backgrounds with a soft top sheen — in a neutral
  graphite/silver palette (Grey) and a deep navy/blue palette (Blue). Enable
  either with ``config['theme'] = 'liquid-glass-grey';`` or
  ``config['theme'] = 'liquid-glass-blue';``.

v3.42.5 (14-8-2026)
-------------------

* **Fixes**

- Fixed the **News** widget never showing an icon even with the Widget
  Editor's Icon checkbox on. Checking Icon without typing a custom value
  relies on the widget's own default icon (the same pattern Weather already
  uses), but News had none to fall back to. Added a default news icon.
- Fixed the **Sunrise/Sunset** widget never showing an icon or a title.
  Unlike every other block, this widget builds its own markup instead of
  going through the shared container/icon/title rendering, so the Icon and
  Title options in its Widget Config popup were saved correctly but never
  actually painted onto the block. It now reads and renders them, using its
  own default icon (it had none to fall back to, unlike News/Weather) and a
  small, compact icon+title header row sitting above the sunrise/sunset
  line - like every other device/widget - instead of the oversized,
  full-width title style a large widget header uses. On grid screens that
  header and the sunrise/sunset line previously also got flexed onto a
  single, cramped row instead of stacking properly; both rows now stack
  vertically there too, matching column/classic mode. The header also sits
  flush at the top-left of the block now, matching every other device and
  widget, instead of being centered with empty space above it - but only
  when a header actually renders: with Icon and Title both off, the
  sunrise/sunset line is the block's only content again and correctly stays
  vertically centered on a grid screen, instead of also being pinned to the
  top.
- Fixed **Multi Device** and **Custom Device** creation silently defaulting
  the "Updated" (last update timestamp) option off, with no checkbox in
  either creation popup to turn it on — the only way to enable it was to
  create the device first, then separately reopen its Device Config popup.
  Both creation popups now show an Updated checkbox, checked by default.
- Fixed Custom Device and Multi Device's Icon checkbox not actually turning
  the icon off: unchecking it and saving left the icon showing (falling
  back to the underlying Domoticz device type's own default icon) and
  reopening Device Config showed the checkbox checked again. The Device
  Editor always writes a full replacement of the block, and the checkbox
  being off correctly sent an empty icon value, but the config writer
  skipped writing it whenever it was empty specifically for this block kind
  - so the property ended up simply absent instead of explicitly cleared,
  which read back as "never configured" rather than "off".

v3.42.4 (14-8-2026)
-------------------

* **Fixes**

- Fixed multi-camera blocks rendering invisible (0-height) thumbnails on
  grid screens (`#132 <https://github.com/MadPatrick/dashticz/issues/132>`_).
  Each camera in the ``cameras`` array is mounted in its own wrapper element
  alongside its siblings, one level deeper than the grid CSS's normal
  ``min-height``/width rules reach (those only match a block's direct
  wrapper). Since each camera's own thumbnail image is absolutely
  positioned, its wrapper collapsed to zero height and the images never
  rendered. The per-camera wrappers on a grid screen now lay out side by
  side and fill the block's full height again, matching column/classic mode.
- Fixed the Device Editor's **Dial** checkbox producing a plain on/off
  switch instead of a gauge when applied to one value of a multi-value
  Domoticz device, e.g. a combined Temp + Humidity sensor (`#118
  <https://github.com/MadPatrick/dashticz/issues/118>`_ follow-up). Add
  Device offers such sensors as separate per-value rows (idx ``12_1``,
  ``12_2``, ...) so classic gauge/switch blocks can bind to a single value,
  but the Dial widget reads the whole Domoticz device to detect its type and
  couldn't resolve a sub-value idx to any device. Checking Dial on one of
  these rows now saves the device's base idx instead, so the dial correctly
  detects the combined sensor type and renders a gauge.

v3.42.3 (13-8-2026)
-------------------

* **Fixes**

- Fixed a once-set iframe (or camera/log/timegraph) height on a grid screen
  being impossible to remove again via Device Editor (`#100
  <https://github.com/MadPatrick/dashticz/issues/100>`_ follow-up). An
  earlier fix in 3.42.1 stopped Widget Editor from resending a stale cached
  height, but Device Editor had its own separate copy of the same caching
  bug: it hydrated a widget's stored height from CONFIG.js unconditionally
  and resent it on every Device Editor save — including a save that only
  touched a completely different device — silently reinstating a height the
  user had already cleared via the widget's own field. Grid mode now only
  keeps a height a widget's own field explicitly (re)sets on that save;
  column mode is unaffected.

v3.42.2 (13-8-2026)
-------------------

* **Fixes**

- Fixed the Domoticz log widget triggering a spurious outer scrollbar on
  grid screens, even when the tile visually had enough room (`#105
  <https://github.com/MadPatrick/dashticz/issues/105>`_). ``.log .items``
  already scrolls internally on purpose once there are more log lines than
  fit, but the outer ``.dt_block`` was only floored by the generic grid
  ``min-height: 100%`` rule, not capped — so a fraction of extra height from
  title/content rounding let it grow past its own grid row, and the grid
  item's own ``overflow: auto`` then added a second, unwanted scrollbar
  around the whole tile. Capped the log widget's block to its row height,
  matching the same fix already applied to the iFrame/WAQI/clock widgets.

v3.42.0 (12-8-2026)
-------------------

* **Enhancements**

- Device Editor: the Device Config popup now has a **Dial** checkbox next to
  Icon/Data/Updated, writing ``type: 'dial'`` to CONFIG.js so the block
  renders using the :ref:`dial <dial>` block instead of the default one.
  Applies to plain devices, Domoticz groups/scenes, dummy blocks and Custom
  devices — all of which share this same popup. ``type`` itself stays a
  rejected/reserved name in the Custom fields section; the checkbox is the
  only way to set it. Dial-specific parameters (``color``, ``min``, ``max``,
  ``subtype``, ``values``, etc.) remain configurable via Custom fields.
- Checking the **Dial** checkbox now shows an inline hint explaining that
  the remaining dial options are set manually via Custom fields, with a
  link to the dial documentation.
- Documented the dial block's previously-undocumented ``scale`` parameter
  (a multiplier on the dial's automatically measured/configured size) as
  the supported way to manually fine-tune a dial that still renders too
  large/small for its block. It isn't a reserved Custom field name, so it
  already works via the Device Editor's Custom fields with no code change.

* **Fixes**

- Dial blocks could render far larger than their block (up to a hardcoded
  240px font-size) whenever the automatic size measurement failed — for
  example on a block sitting on a screen that isn't the active tab at mount
  time, where the container is ``display:none`` and has zero measured
  width. The dead ``height < 0`` guard in ``js/components/dial.js`` never
  actually caught this (a failed measurement yields ``NaN``/``0``, never a
  negative number), so ``fontsize`` became ``NaN``, the resulting inline
  style was invalid and got dropped, and the oversized CSS default won.
  The guard now correctly detects a failed measurement and falls back to a
  sane default (also lowered the CSS backstop default from 240px to 100px).
- The dial's default face/content area (``.dial-container``/``.dial-center``)
  left a visibly roomy margin before the outer ring. Tightened from 90%/85%
  to 93%/88% — still comfortably inside the 95% already used for ``fixed``
  dials, so the ring, needle and numbers keep their existing clearance.
- Dial sizing now measures its actual rendered block (both width **and**
  height, using the smaller of the two — the dial is always a perfect
  circle) via a live ``ResizeObserver``, instead of only re-measuring width
  at mount time. Resizing a dial's block in the editor (grid row/column span
  or classic column width) now updates the dial live, matching what you see
  right after saving instead of only after a reload.
- Fixed two further sources of scrollbars around a dial block on grid
  screens (``.dt-grid-item`` scrolls on overflow):

  - ``getContainer()`` gives a block's *outer* wrapper the component name as
    a CSS class too, which for the dial component is literally ``dial`` — so
    the live-resize code's ``.dial`` selector also matched that outer
    wrapper (not just the template's own inner circle) and inflated its
    (and everything em-sized inside it) font-size, overflowing the block
    sideways. Scoped to ``.dt_content .dial``, matching the dial's own CSS.
  - The colored ring/slice indicator is rotated (``transform:
    rotate(-140deg)``), so its axis-aligned bounding box is wider/taller
    than its own size; the old ``clip: rect()`` used to shape it into a
    pie-slice only clips *painting*, not layout, so the full rotated box
    still counted toward the scrollable area of every ancestor. Wrapped in
    a new ``.dial-ring-clip`` container (not ``.dial`` itself, which would
    also clip the dial's own intentional glow/flash effect).
  - The needle (drawn via a CSS border-triangle, deliberately a little
    longer than ``.dial``'s own radius so its tip reaches the ring) was
    never clipped by anything either, contributing a small but constant
    overflow regardless of the needle's rotation angle/device value —
    confirmed with a dimmer dial swept across its full 0–100% range.
    Wrapped in a new ``.dial-needle-clip`` container.

v3.41.7 (12-8-2026)
-------------------

* **Fixes**

- Screen Editor: the config-cog for a widget that also carries its own
  ``idx`` (TimeGraph, whose catalog entry uses ``idx`` as the fallback
  device for value rows without one) opened that idx's plain Device
  Config popup instead of the widget's own Widget Config. ``_resolveBlock``
  now checks whether a block is a recognised widget before falling
  through to its idx-based device-detection fallback.
- Multi Device and Custom Device now get a sensible default icon
  (matching their own popup's header icon) when the user doesn't type one
  in — previously the saved block carried no ``icon`` field at all, and
  since these devices aren't a real, recognised Domoticz device type there
  was nothing else to derive an icon from, so the tile rendered with none.

v3.41.6 (11-8-2026)
-------------------

* **Fixes**

- Domoticz log widget: the Widget Config editor's grid-mode default size
  used to scale proportionally from the widget's column-mode width (12,
  i.e. full width), producing a short full-width strip. It now defaults to
  an 8x8 grid cell (in grid columns/rows) instead, independent of the
  column-mode default the widget still uses outside grid screens.

v3.41.5 (11-8-2026)
-------------------

* **Enhancements**

- Device Editor: the Device Config popup now has a **Title** checkbox next
  to Icon/Data/Updated, toggling ``hide_title`` the same way the Widget
  Config editor's Title checkbox already does. Title text remains a typed
  Field/Setting; this only controls whether it's shown. Applies to plain
  devices, the separator/title bar block (**Tussenbalk**), Slide button,
  Multi Device, and Custom device — all of which share this same popup.

v3.41.4 (11-8-2026)
-------------------

* **Fixes**

- Clock widgets (Basic clock, Flip clock, Station clock, Hayman clock)
  ignored the Widget Config editor's Title checkbox (and a hand-written
  ``hide_title``/``title`` in ``CONFIG.js``): each clock's own render
  overwrote ``.dt_content``/``.dt_block``, which also holds the
  ``.dt_title`` element that ``dashticz.js`` builds from
  ``block.title``/``block.hide_title``, wiping it out again right after
  it was set. The clocks now render into ``.dt_state`` instead, leaving
  the title alone.

v3.41.3 (11-8-2026)
-------------------

* **Code**

- Fixed a stale ``$forceClone`` regex assertion in
  ``tests/php-security.test.js`` (still expected the pre-issue-#98 shape of
  that check).
- Removed ``tests/phpsecurity.test.js``, a stale duplicate of
  ``tests/php-security.test.js`` that had drifted out of sync with it.

v3.41.2 (11-8-2026)
-------------------

* **Enhancements**

- Radio Widget Config: each station row now only has a Remove button. A
  single Add station button is shown once, next to the Display options
  checkboxes, with the station list between the checkboxes and the Custom
  fields section.
- Grid layout: lowered the minimum block height from 4 rows to 2 (already
  proven safe for the Miniclock widget). A block whose content needs more
  room than that simply gets its own internal scrollbar.

* **Fixes**

- Sunrise/Sunset: resizing the widget's height in a grid layout no longer
  reverts to a small block. ``renderSunrise`` builds its own markup, which
  did not receive the existing rule that lets other blocks fill their
  reserved grid cell; only the visible content was affected, the stored
  size was never actually lost.

v3.41.1 (11-8-2026)
-------------------

* **Enhancements**

- Added four existing Dashticz Special Widgets to the graphical Widget
  Config editor as a configuration/management layer on top of their
  existing implementations — none of them were rewritten:

  - **Domoticz log** (:ref:`customlog`): Title, Width, optional Height,
    optional Aspect ratio, Scroll timeout, and a checkbox for ``ascending``
    ("newest log lines at the bottom"). Written to ``blocks['log']``, so
    ``columns[4] = {blocks: ['log']}`` keeps working unchanged.
  - **OWM widget** (:ref:`owmwidgets`): API key, Layout (1-24), City and
    Country, each optional. An empty API key/City/Country is never written
    to the block, so ``config['owm_api']``/``owm_city``/``owm_country``
    keep working as the fallback.
  - **Sunrise / Sunset** (:ref:`sunrise`): added with only the generic
    title/width/custom-fields options, matching how little the existing
    ``sunrise`` block actually uses. Written under the bare ``sunrise``
    key, so ``columns[1]['blocks'] = ['sunrise']`` keeps working.
  - **Timegraph** (:ref:`timegraph`): Main IDX, Duration, Height, X/Y-axis
    label counts, X-axis labels toggle, Animation, Line tension, Point
    radius, and a dynamic, unlimited list of values. Each value row has its
    own optional IDX, a Value (e.g. ``Temp``, ``Usage``, or the special
    ``NettUsage``) and an optional Label — a value row without its own IDX
    falls back to the block's main IDX, matching ``DT_timegraph``'s
    existing fallback logic, so both single-device and multi-device
    Timegraphs can be built from the GUI.

- Added a **Radio** widget to Widget Editor, built on the existing
  Streamplayer block. Add and remove radio stations (name + stream URL) from
  a repeatable list; saved stations are written as
  ``blocks['streamplayer'].tracks``, the same shape a hand-written
  ``_STREAMPLAYER_TRACKS`` global uses, so existing Streamplayer
  configurations keep working unchanged. ``tracks`` is a managed property,
  so it does not also appear as a raw JSON row in the generic Custom fields
  section. See :ref:`customstreamplayer`.

- Added a **Multi Device** type to the Screen Editor's add menu, to combine
  several IDX/value pairs — optionally from different Domoticz devices —
  into one block, for example ``blocks['combine'] = {idx: 43, values:
  [{value: '<NettUsage>'}, {idx: 1247, value: '<Temp>'}]}``. It is built on
  the existing Custom Device engine: a ``values`` row without its own
  ``idx`` falls back to the block's own ``idx``. See :ref:`dom_blockparameters`.

* **Fixes**

- Screen Editor: the config cog was missing for devices/widgets added by
  hand in CONFIG.js using the documented syntax (for example
  ``blocks['weather'] = {type: 'weather'}``), rather than the Widget
  Editor's own ``widget_xxx`` block keys. The Screen Editor now also
  resolves a widget from its block's ``type``/shape, matching how Widget
  Editor itself already identifies existing blocks.

- Widget titles set via the config menu were not visible on the dashboard
  and reverted after every reload. ``getBlockConfig`` in ``js/dashticz.js``
  applied a translated default title to any Widget-Editor block
  unconditionally, even when the block already defined its own ``title``,
  so a saved custom title was immediately overwritten again on render. It
  now only falls back to the translated default when the block does not
  define its own title.

- iFrame widget: new blocks now default ``scaletofit``/``aspectratio`` to
  empty instead of ``300``/``0.9``, so a newly added iFrame simply fills the
  tile's own width/height instead of assuming a fixed-width embedded page.
  Existing blocks that already set these values are unaffected. In a grid
  layout, an iFrame with neither set now measures and fills its grid cell's
  own height instead of collapsing to the browser's small default iframe
  height. See :ref:`Frames`.

* **Code**

- Custom Device and the new Multi Device popup now start with an empty IDX
  and device name instead of showing example values (``1380`` /
  ``BTC_Price``) that could be mistaken for defaults. Existing Custom
  Devices are unaffected.

v3.41.0 (10-8-2026)
-------------------

* **Enhancements**

- The Air Quality widget (``longfonds`` in CONFIG.js, id/key kept for backward
  compatibility) now renders through the World Air Quality Index (WAQI)
  component instead of the Longfonds/RIVM postcode lookup, which is why it was
  no longer working. Configure it with a WAQI city code (found on
  https://aqicn.org/) and a layout, both in Widget Editor or Settings ->
  Widgets -> Air Quality. The ``longfonds_zipcode``/``longfonds_housenumber``
  settings and ``js/components/longfonds.js`` are removed; the (previously
  unused, disabled) ``js/components/waqi.js`` component is now enabled and
  reads the ``waqi_city``/``waqi_layout`` global settings.

* **Fixes**

- Public transport widget: added the missing default icon
  (``fas fa-train``) to ``js/components/publictransport.js``. The widget
  catalog already showed a train icon when picking the widget, but the
  component itself never wrote one into ``defaultCfg``, so a newly created
  widget had no icon at all unless one was set by hand.

- Device Editor: saving a device still failed with "requires a non-empty XMLTV
  URL" when an XMLTV TV Guide widget configured the normal way (its URL set as
  the global ``xmltv_url`` setting, via Widget Editor) was on the same screen.
  The earlier fix for this (issue #98) only checked the block's own
  ``xmltvurl`` property, but that property is empty for a widget using the
  global setting — so the resubmitted payload still carried an empty URL and
  ``savewidgets.php`` still rejected the save. It now falls back to
  ``settings.xmltv_url`` when the block has no URL of its own.

v3.40.6 (10-8-2026)
-------------------

* **Enhancements**

- Device Editor: the Separator/title bar block now has an **Icon** checkbox and
  value, same as other special blocks. Previously it had no dedicated icon
  option, and typing ``icon`` into its Custom Fields section was rejected with
  "This field is duplicated or reserved" because ``icon`` is a managed property
  everywhere else — there was simply no supported way to add one. The block's
  rendering already draws a leading icon for any block type, so this only
  needed the missing Device Editor UI and ``saveblocks.php``/``configwriter.php``
  wiring to carry the icon through to ``CONFIG.js``.

v3.40.5 (10-8-2026)
-------------------

* **Code**

- Removed ``configwriter_normalise_text_alignment()`` from ``js/configwriter.php``,
  a leftover helper from the removed alignment editor that was no longer called
  anywhere.
- Updated a stale ``tests/php-security.test.js`` assertion for the grid layout
  writer's ``$forceClone`` check, which still expected its previous form and
  never matched the current cross-screen ownership logic (commit a88f728).

v3.40.4 (10-8-2026)
-------------------

* **Fixes**

- Device Editor: saving from Device Editor now fails with a 400 error
  ("XMLTV TV Guide requires a non-empty XMLTV URL" / "iFrame requires a
  non-empty URL") when adding or editing *any* device, as long as an
  ``xmltvguide`` or ``iframe`` widget block already exists on the dashboard.
  Device Editor resubmits every existing widget block to ``savewidgets.php``
  on each save, but it never copied the block's ``xmltvurl``/``frameurl``
  (or the widget's other saved options) into that resubmission, so the
  server-side validation added for those two widgets always saw an empty
  URL and rejected the whole save. Device Editor now carries those fields
  over like it already does for the calendar widget's ``icalurl``, so
  adding a device no longer breaks dashboards that also use the XMLTV TV
  Guide or an iFrame widget. (#98)

v3.40.3 (10-8-2026)
-------------------

* **Fixes**

- Grid screens: widgets created (or resaved) from the Widget Editor no longer get a
  default fixed pixel ``height`` written into their block config. A grid item's
  height is already determined by its grid-row span; the leftover column-layout
  default fought that sizing and caused iframes, camera/image widgets and other
  dynamically-sized content to be clipped or leave empty space, especially on
  mobile stacking. ``renderBlock`` now also skips forcing a block's configured
  ``height`` as inline CSS when it renders inside a grid item, so dashboards with
  an already-saved default height are fixed immediately without editing
  ``CONFIG.js``. Column-mode layouts are unaffected: they still get the catalog
  default height needed to pack columns, and any explicitly-set height keeps
  working in both modes.

v3.40.2 (7-8-2026)
------------------

* **Fixes**

- Grid screens: placing the same device or widget on both a normal screen and the
  standby screen now keeps independent positions for each screen.  Previously the
  grid position was stored in the shared ``blocks['ref']['grid']`` global, so the
  second screen's save silently overwrote the first screen's position and both
  screens rendered at the same location.  The config writer now stores each block's
  grid position as a per-screen ``{key, grid}`` inline descriptor inside
  ``screens[N]['blocks']`` / ``standby_screen['blocks']``, and ``renderGridScreen``
  reads the per-screen grid from that descriptor instead of from the shared
  ``blocks`` object.  Old-format configs (string refs with ``blocks[ref].grid``)
  remain fully backward-compatible.
- Layout Editor now recognises Domoticz group/scene block references (for
  example ``s1``) as normal configurable devices. Their top-left edit-mode control
  is now the same configuration cog used by other devices, and it opens the
  existing Device Config popup instead of showing only the move icon.
- Widget custom titles edited from Device/Widget Config now stay screen-local:
  the rendered widget block title changes on-screen, while widget catalog/menu
  labels remain language-driven and no longer inherit a saved block title.
- The Screen Editor add menu now includes a dedicated **Slide button** tile.
  It opens a small popup (similar to Custom devices) that saves a named block
  with ``slide``, ``key``, ``title`` and optional ``icon`` properties for quick
  page navigation buttons.

v3.40.1 (7-8-2026)
------------------

* **Fixes**

- Theme settings panel: ``_getStoredCssVarOverrides`` now only reads CSS variable
  overrides from the ``dashticz-theme-vars`` block written by ``savecustomcss.php``
  (an inline ``<style>`` element), not from theme stylesheet ``<link>`` rules.
  Previously the function scanned all ``<link>`` stylesheets including
  ``creative.css``, which caused ``_hasThemeCssVarCustomizations`` to always
  return ``true`` even when no user overrides were saved.  The ``(custom)`` marker
  in the theme dropdown therefore never cleared after a reset, making saved changes
  appear not to take effect.

v3.40.0 (7-8-2026)
------------------

* **Enhancements**

- Data checkboxes in Device Config and Widget Config now use positive semantics:
  checked shows the data text, while unchecked writes ``hide_data: true``.
- The Screen Editor add tile is now labeled **Devices**.
- Device tiles in Layout Editor show a top-left configuration cog that opens the
  existing Device Config flow.
- The Wizard icon now uses ``fa-wand-magic-sparkles`` in all editor topbars.
- Layout Editor widget tiles now use the same top-left configuration cog as
  devices and open the matching full Widget Config. Device/Widget config headers
  include the name of the tile being edited.
- Removed the obsolete editor text-alignment classes/writer support and changed
  the default normal-screen background to ``/img/custom/BG_Dashticz_bw.png``.

* **Code**

- Bumped the beta package and runtime version to 3.40.0 and updated regression
  coverage for the editor controls.

v3.30.3 (5-8-2026)

* **Enhancements**

- Device Editor rows now use a cog button that opens **Device Config**. The
  existing Icon, Data, Updated, Switch and Title controls and visual
  left/center/right alignment buttons are grouped in that popup. The Device
  Editor is hidden while the popup is open so the configuration always remains
  in front; it returns after OK or Cancel.
- Device Config now also contains repeatable Field/Setting rows for typed custom
  device parameters. Checkboxes are larger and the smaller alignment controls
  have a visible localized label loaded from ``lang/*.json``.
- Widget Config now includes Icon, Data, Updated and Title options plus
  repeatable Field/Setting rows for typed custom block parameters.
- The generated ``blocks[...]`` definitions now save and reload those settings
  through the existing Device Editor flow, including helper title blocks.
- Per-device alignment is also maintained in an isolated generated section of
  ``custom/custom.css`` without replacing hand-written CSS.

* **Code**

- Updated English, Dutch and French editor translations, validation and
  source/playwright tests. Existing ``CONFIG.js`` variables and alignment
  options remain supported and the version number is unchanged.

v3.30.2 (4-8-2026)

* **Fixes**

- Theme settings: after selecting the "original" (reset) option, the reset entry no longer reappears in the dropdown while the panel is still open.

v3.30.1 (5-8-2026)

* **Enhancements

- Switching from Custom mode to Wizard mode now shows a clear warning that the
  current dashboard configuration will be removed and a clean page will be
  created.
- Added a new **Theme** category to the settings menu.
- Moved Dashticz theme selector, background image picker, and Pad/URL from the Screen settings to the Theme settings.
- Added color pickers for CSS custom properties (``--main-bg``, ``--home-bg``, ``--border-color-*``, ``--button-*``, ``--text-*``, ``--selector-bg``, ``--blocktitle``) in the Theme panel.
- Added font-size inputs for ``--font-small`` and ``--font-large``.
- Color and font overrides are written to ``custom/custom.css`` (inside a ``/* dashticz-theme-vars */`` block) so they take effect on top of the active theme without touching ``CONFIG.js``.

* **Fixes

- When switching from Custom mode to Wizard mode, `CONFIG.js` now removes all
  Blocks, Columns and Screens while keeping the existing config settings.

* **Code

- Limited the mode-switch change to the Wizard confirmation text and the
  configuration cleanup written by `saveconfigmode.php`.

v3.30.0 (4-8-2026)

* **Changes

* **Device Editor

- Added the missing `Title` field to dummy devices and title blocks.
- Added the following options to dummy devices:
  - Icon
  - Hide data
  - Last update
  - Switch
- Ensured these values are correctly loaded from and saved to `CONFIG.js`.
- Fixed the alignment of dummy devices and title blocks so their controls match normal device rows.
- Fixed an issue where `Hide data` was incorrectly shown as enabled for existing blocks without an explicit `hide_data` setting.
- Only writes `hide_data: true` when the option is actually enabled.

* **Hide data

- Fixed `hide_data: true` being ignored when the Modern Dark theme was active.
- Fixed two incorrect references to the global `blocks` object instead of the current `block`.
- `hide_data` now behaves consistently across all themes.

* **Layout Editor / Move mode

- Fixed widgets remaining in move mode after being updated by Domoticz.
- When a Domoticz refresh replaces a widget DOM element, the Layout Editor now updates its internal element reference.
- Editor overlays and temporary move-mode classes are now removed correctly when move mode is closed.
- Added cleanup safeguards for overlays and drag/drop classes.
- Preserved block dimensions and editor controls when a widget is refreshed during editing.

* **Modern Dark theme

- Restored the default block height to 120 px so it aligns with the 10 px layout grid.
- Fixed standby background images being overwritten by the theme.
- Kept the top-bar clock transparent without its own background, border or shadow.
- Restored the intended title-group panel styling.
- Added a minimum height for dropdown controls.
- Corrected garbage-widget alignment.
- Restored the intended block spacing and border transparency values.

* **Settings cleanup

- Removed the obsolete and unused `edit_mode` setting.
- Removed its default value and translations.
- Updated the related tests.

* **PHP compatibility

- Replaced deprecated PHP string-offset syntax in the legacy iCalendar parser.
- The parser is now compatible with PHP 8.

v3.23.7 (2-8-2026)
------------------

* **Consistent localization for settings and widgets**: user-facing text in
  Settings, Device Editor, Widget Editor, Layout Editor, screen controls and
  widget status/error messages is now sourced from ``/lang/*.json``. Dashticz
  always loads ``en_US.json`` as the base and recursively overlays the selected
  locale. Missing locale entries therefore fall back to English without mixing
  in hard-coded Dutch or French text.

* **Topbar clock and widget sizing options**: the topbar Mini clock now has a
  transparent background in Custom mode. Calendar exposes a visible-row limit
  (``maxitems``, default 15). Garbage exposes both ``maxitems`` (default 4) and
  ``maxdays`` (default 32), and stores both properties in the generated block.

* **Responsive iframe defaults**: newly added iframe widgets now default to
  ``scaletofit: 300`` and ``aspectratio: 0.9`` and omit a fixed ``height``.
  Existing iframe blocks that use only ``height`` remain unchanged and fully
  supported.

* **Fix topbar block order**: blocks listed in ``columns['bar']['blocks']``
  now appear in the configured order. Previously ``sunriseholder`` (and any
  other block without an explicit CSS ``order`` value) defaulted to ``order:0``
  and was always placed before ``logo`` and ``miniclock``, regardless of their
  position in the config. Content blocks now rely on DOM order (which already
  matches the config), while only the screen-switcher and settings cluster are
  pinned to the far right via high CSS order values.

* **Restore adding devices and widgets**: the Device Editor now sends the
  immutable ``device_<IDX>`` reference with every selected Domoticz device for
  the complete blocks/layout save sequence. The Widget Editor similarly gives
  new widgets their catalog reference immediately and retains existing custom
  widget references. Adding tiles therefore works again after the IDX-key
  migration in both column and grid layouts.

* **Start Wizard with an empty configuration**: switching an otherwise empty
  ``CONFIG.js`` to Wizard now creates an empty grid for screen 1 instead of
  reporting that no blocks could be converted. The Device and Widget editors
  can immediately populate the new screen. This empty bootstrap remains
  separate from the delete-screen operation.

v3.23.6 (1-8-2026)
------------------

* **Stable Domoticz device keys**: blocks written by the Device Editor now use
  ``device_<IDX>`` or ``device_<IDX>_<subidx>`` instead of a mutable Domoticz
  name. Generated normal-device blocks omit ``title``, so the dashboard follows
  later Domoticz renames. Existing hand-written keys and explicit titles remain
  supported and editor-managed layouts migrate on their next save. Grid saves
  also remove their superseded generated column section, preventing duplicate
  old-name and IDX-key definitions. Repeated saves reuse the same IDX key rather
  than producing suffixed duplicates such as ``device_1498_2``.

* **Modern Dark garbage alignment**: the Garbage widget now right-aligns its
  collection text while retaining the garbage icon on the left.

* **Movement mode and live updates**: Domoticz device refreshes no longer
  remove the editor overlay or restore the old fixed pixel height. Updated
  blocks therefore remain draggable and resizable throughout the edit.

* **XMLTV grid sizing**: the TV Guide tile now follows its assigned grid row
  span in both movement mode and the dashboard. Only programme rows that fit
  completely are shown, extra rows return when enlarged, and no internal
  scrollbar is displayed.

Enhancements
~~~~~~~~~~~~

* **Dynamic theme selector**: **Settings > Display > Dashticz-Theme** is now a dropdown populated from valid theme folders in ``themes/``. A theme is listed when ``themes/<name>/<name>.css`` exists; **Default** and existing manually configured values remain available.

* **Device Editor helper blocks**: the add selector now starts with **Dummy device** and **Title**, separated from Groups, Scenes and Devices by divider rows. Dummy devices request a positive IDX and generate ``blocks['dummyblock_N']`` with ``hide_data: true``; titles request text and generate an IDX-free ``blocks['Title_N']`` with ``type: 'blocktitle'``, width 12 and height 120px. Both types work in column and grid layouts. Grid titles default to three rows, may be resized down to three rows and do not show a scrollbar at that height. Modern Dark title blocks use the theme panel background, border, radius and shadow, with title text at the top left. Dutch, English and French strings are included; other locales safely use the English fallback.

Fixes
~~~~~

* **XMLTV TV Guide — consistent setting storage**: the Widget Editor now stores the XMLTV widget's URL, channel filter, maximum items, layout, separator, and refresh interval as global ``config['xmltv_*']`` settings, matching the pattern already used by widgets such as Sonarr.  Generated XMLTV blocks now use ``type: 'xmltvguide'`` and read those shared settings automatically, while existing hand-written blocks that keep ``xmltvurl`` / ``channels`` / ``maxitems`` directly on the block remain supported as overrides.

v3.23.5 (1-8-2026)
------------------

Fixes
~~~~~

* **XMLTV TV Guide — settings not saved**: in grid mode, changing the XMLTV URL (or any other XMLTV widget setting) via the widget-editor settings popup now persists correctly.  Previously ``savegridlayout.php`` would re-apply the stale block definition from the old grid-layout section of ``CONFIG.js`` instead of the freshly-saved definition written by ``savewidgets.php``, silently discarding the change.  Additionally, the widget editor now reads back ``layout``, ``separator`` and ``refresh`` from an existing saved block when the settings popup is opened in grid mode.

v3.23.4 (1-8-2026)
------------------

Fixes
~~~~~

* **XMLTV TV Guide**: the XMLTV widget now stays on its own XMLTV data path instead of falling back to the legacy ``tvgids.nl`` JSON API when ``channels`` is configured.  Widget saves now preserve the XMLTV-specific ``layout``, ``separator`` and ``refresh`` options during Widget/Layout Editor updates.  Public XMLTV feeds can now be fetched through a dedicated PHP endpoint that caches downloads for 24 hours and accepts plain XML plus ``.gz`` and ``.zip`` guide files.

v3.23.3 (1-8-2026)
------------------

Fixes
~~~~~

* **Default topbar height**: when no theme is selected, the topbar now uses the same compact height as Modern Dark.
* **Topbar screen-switcher PNG icons**: when **Custom iconen topbalk** is enabled, the Standby and screen buttons now automatically use the bundled ``Standby.png``, ``One.png``, ``Two.png``, ``Three.png``, and ``Four.png`` assets when no explicit per-screen icon is configured.  These screen-switcher PNG icons now render at 30px.

v3.23.2 (1-8-2026)
------------------

Fixes
~~~~~

* **Topbar custom icons**: renamed the topbar icon setting from *"Default iconen topbalk"* to **"Custom iconen topbalk"** and corrected the logic so that **off** (default) keeps Font Awesome icons and **on** switches to custom PNG images from ``img/icons/``.  The fix applies consistently to the main topbar, the Standby-screen editor icons, and the fullscreen toggle.

v3.23.1 (1-8-2026)
------------------

Enhancements
~~~~~~~~~~~~

* **Topbar icons — PNG mode**: a new setting **"Default iconen topbalk"** (``topbar_use_png_icons``) has been added to the *Screen* settings tab.  When the checkbox is **on** (default), the topbar action buttons (Add devices +, Add widgets 🧩, Move tiles ✤, Settings ⚙, Fullscreen ⛶) continue to use Font Awesome icons as before.  When it is **off**, they switch to custom image files from ``img/icons/``: ``Plus.png``, ``Puzzle.png``, ``Arrows.png``, ``Cog.png``, ``Expand.png`` (and ``Minus.png`` for the compressed-fullscreen state).  The setting also applies to the editor icons shown on the Standby screen.  Existing configs without the setting behave exactly as before.

~~~~~~~~~~~~



v3.23.0 (1-8-2026)
------------------

Enhancements
~~~~~~~~~~~~

* Widget editor / screenswitcher: widget tile names and editor-icon tooltips ("Add devices", "Add widgets", "Move and scale tiles") are now translated using the active language file (``/lang/<locale>.json``).  English is used as fallback when a key is missing.  New keys ``add_devices``, ``add_widgets``, and ``move_tiles`` have been added under ``settings.widgeteditor`` for ``en_US``, ``nl_NL``, and ``fr_FR``.

* **Screen-switcher icons**: the topbar buttons for Screen 1, 2, 3 … and the Standby button now support custom icons.  Set ``screens[n]['icon']`` in ``CONFIG.js`` to any Font Awesome class string (``'fas fa-home'``) or an image path relative to the Dashticz root (``'img/icons/home.svg'``).  For the Standby button use ``standby_screen['icon']`` or ``config['standby_icon']``.  A new ``img/icons/`` directory is provided for local icon storage; SVG, PNG, and other image formats are all supported.  All existing configs without ``icon`` keys continue to work unchanged — the buttons fall back to the original number/letter text.

* **Screenswitcher i18n**: the topbar screen-switcher button labels (Standby, Screen #, Add screen, Delete screen) are now driven by a new ``screenswitcher`` section in each ``/lang/<locale>.json`` file.  Previously the "Add screen" and "Delete screen" tooltips were hard-coded in Dutch.  All 28 bundled language files have been updated.  English is the automatic fallback when a key is absent.

* Device Editor: the "Add device from Domoticz" dropdown now lists items in the order Groups, Scenes, then Devices (each group alphabetically), instead of a flat alphabetical sort across all types.
* Device Editor: Domoticz groups and scenes are now listed in the "Add device from Domoticz" dropdown with a ``Group_`` (or ``Scene_``) prefix so they can be added to any screen.  Saved group blocks use the group's scene key (e.g. ``s1``) directly as the block reference, matching the hand-written CONFIG.js convention.

* Widget editor: an **iFrame** widget has been added to the widget catalog.  It uses the existing ``DT_frame`` component and generates a block with ``frameurl`` in ``CONFIG.js``.  Configurable options are: URL (required), height (px), scrollbars (on/off), scale-to-fit width, force cache refresh, and refresh interval.  Translations for the new widget and its settings have been added to ``en_US``, ``nl_NL``, and ``fr_FR``.  Existing hand-written ``frames.*`` blocks (using ``frameurl``) are automatically recognised by the widget editor when the screen is opened.

* A new **XMLTV TV Guide** widget (``DT_xmltvguide``) has been added.  It fetches guide data from any XMLTV-compatible source (WebGrab+Plus, EPG123, Jellyfin, Tvheadend, etc.) and displays current and upcoming programmes.  The ``xmltvurl`` block property selects the data source; ``channels`` filters by channel id or display-name; ``maxitems``, ``layout``, and ``separator`` control the presentation.  Translation strings for loading, error, and no-programme states have been added to all supported language files.  See :ref:`xmltvguide` for full documentation.

~~~~~~~~~~~~


Fixes
~~~~~

* Widget editor: widget tile names now always reflect the active language when the device-editor popup opens, even when a hardcoded ``title`` (e.g. ``title:'Afval'``) is present in the ``blocks[...]`` definition in ``CONFIG.js``.  The translated name from the language file (``settings.widgeteditor.*_title``) now takes priority over any stored title for all known widget types.  Type-mapped widgets (blocks defined with a ``type:`` property rather than a ``widget_xxx`` key) are fixed in the same way.



v3.22.2 (1-8-2026)
------------------

Enhancements
~~~~~~~~~~~~

* Config mode: the Custom/Wizard switch now defaults to **Custom** when ``config["config_mode"]`` is absent from CONFIG.js (hand-written configs are treated as Custom). On startup and on every settings save the auto-detected value is written back to CONFIG.js so that subsequent loads resolve it directly.


v3.22.1 (1-8-2026)
------------------

Fixes
~~~~~

* Grid Layout Editor: the delete (remove) and resize handles are no longer clipped when a grid item is resized very small or its content overflows the tile boundary — ``overflow`` on the grid item is now ``visible`` while the editor is active.
* Calendar (agenda layouts 0 and 1): the block background now expands to fit all displayed agenda items instead of being capped at a fixed 120 px default.  Users who want a fixed-height scrollable agenda can still set ``height`` explicitly in their block config; layout 2 (monthly view) is unaffected.


v3.22.0 (30-7-2026)
-------------------

Enhancements
~~~~~~~~~~~~

* Standby: Wizard Standby now uses the same free-positioned, editable CSS Grid layout as numbered screens. Existing ``columns_standby`` layouts can be converted after confirmation.
* Grid editors: Device and Widget Editors can add, remove and configure tiles on numbered and Standby grids while retaining existing positions; newly added tiles use the first free cells.
* Grid Layout Editor: vertical placement and resizing now use 20 px rows, giving twice the precision while the horizontal grid remains 24 columns.
* OpenWeather: Config and Widget Editors expose ``showGust`` (No), ``showWind`` (No), ``showDescription`` (Yes), ``showRain`` (Yes), plus a five-choice icon dropdown (``line``, ``linestatic``, ``fill``, ``static`` and ``meteo``).
* Updates: the Update control now appears only in the Info tile; newer versions produce a persistent lower-right overlay notification.

Fixes
~~~~~

* General Settings: Save now updates only submitted settings instead of rebuilding all root configuration, preserving Garbage, Weather and other widget settings plus custom arrays and objects.
* Configuration editors: every save endpoint now follows ``?cfg=...`` (for example ``CONFIG2.js``), validates the filename, and leaves unchanged settings untouched.
* Configuration output: editor-owned settings remain deduplicated and generated layout output stays grouped as blocks, columns and screens without rewriting hand-written content.
* Screens: saving an empty numbered grid removes that screen and renumbers every following screen sequentially from 1, including its generated editor sections and column references.
* Screens: an explicit minus control now removes the active extra screen; screen 1 remains protected.
* Grid Layout Editor: existing screens that explicitly stored the former 40 px row default are migrated to 20 px rows without shrinking their blocks.
* Grid Layout Editor: resize and remove controls remain reachable on one-row tiles, and Domoticz flash updates no longer turn tiles grey while they are being moved.
* Standby: the S-screen is constrained to the viewport; oversized background images use centered ``cover`` cropping and can no longer enlarge the standby canvas beyond the display resolution.
* Topbar and Calendar: restored spacing between weekday and date, and constrained overflowing agenda text to the configured tile background.
* Clock settings: repeated saves now compare against the rendered values and persist each new change.
* Garbage: built-in collection names, empty/error states and provider errors now use language JSON entries (English and Dutch included).
* Topbar: restored the original logo and clock proportions while grouping the screen selector, Custom/Wizard switch and configuration icons at the far-right edge.
* Grid Layout Editor: blocks cannot be resized below two columns by four rows.
* Garbage: collection date names now explicitly follow the language selected under Settings > Localize.

v3.21.7 (30-7-2026)
-------------------

Enhancements
~~~~~~~~~~~~

* Wizard layout: opening a legacy columns screen now offers a confirmed conversion to a compact 24-column grid, including named, numeric and inline blocks. Switching from Custom to Wizard performs the same conversion, ensuring Wizard uses free grid placement.

v3.21.6 (30-7-2026)
-------------------

Fixes
~~~~~

* Grid Layout Editor: the editing canvas now exposes and dynamically adds empty rows, scrolls automatically near the viewport edge, and keeps pointer capture outside the original block area so blocks can be dropped at any grid coordinate.

v3.21.5 (30-7-2026)
-------------------

Enhancements
~~~~~~~~~~~~

* Grid Layout Editor: named blocks on a grid screen can be dragged to new ``x``/``y`` coordinates and resized in ``w``/``h`` grid units. Save persists a safe grid-only override in ``CONFIG.js``; Cancel restores the original layout.

v3.21.4 (30-7-2026)
-------------------

Enhancements
~~~~~~~~~~~~

* Screens: optional CSS Grid layouts place blocks at explicit ``x``, ``y``, ``w`` and ``h`` coordinates while preserving empty cells. Grid dimensions, row height and gap are configurable per screen.
* Grid screens: invalid positions receive safe fallbacks with console warnings, overlapping blocks remain rendered and are marked for diagnosis, mobile screens stack blocks in configured order, and column-based Device/Widget editors are disabled to protect grid configuration.

v3.21.3 (30-7-2026)
-------------------

Enhancements
~~~~~~~~~~~~

* Widget defaults: Google Maps, Camera, Air Quality, News, Weather, Spotify, Sonarr, Calendar, Public Transport, Traffic Information and 112 now use compact 4/12 widths and the requested rounded default heights.
* Camera widget: the Widget Editor can configure multiple named cameras with image and optional MJPEG URLs, using the existing camera carousel.
* Backgrounds: personal images named ``BG_*`` and placed in ``img/custom`` appear in both the **Screen** and **Standby** background selectors. Other filenames stay hidden, and all files in this directory are ignored by Git so updates leave them untouched.

Fixes
~~~~~

* Standby settings: changing the background no longer rebuilds or clears ``columns_standby``, so standby blocks remain accessible and retain their configured widths and positions.
* Standby settings: removed the redundant **Standby blocks** text field; standby content is managed through the Device, Widget and Layout editors.
* Localization: the language selected in **Settings → Localize** now takes precedence over a stale browser language value after saving and reloading.
* Widget editor: widget names, descriptions, controls, statuses and validation messages now use the language JSON files. English and Dutch translations are included.
* Widget editor: opening the widget menu from Standby no longer makes its blue widget icons and grey settings icons white or invisible.
* Widget editor: settings entered while adding a widget to screen 2, another numbered screen or Standby are now retained in ``CONFIG.js`` just like settings entered on screen 1.
* Info: Domoticz, dzVents, Python and PHP versions are retained until the Info panel opens; the server operating system, version and architecture are now shown as well.
* Version check: the comparison now follows the current Git checkout's preferred remote and branch, and its status text is translated.
* Visual editors: saving a layout with tall and short tiles now keeps every tile on the same 12-column grid, preserving its configured width, order and height after reload.

v3.21.2 (28-7-2026)
-------------------

Fixes
~~~~~

* CONFIG.js: visual editor saves now consolidate generated output into one section with settings at the top, followed by grouped blocks, columns and screens. Existing separate Device, Widget and Layout Editor sections are migrated automatically on the next save.

v3.21.1 (28-7-2026)
-------------------

Fixes
~~~~~

* Modern Dark: restored the larger 56 x 44 pixel selector-button touch targets that were accidentally removed while adjusting the theme colours.

Documentation
~~~~~~~~~~~~~

* README: documents the first-run wizard, Wizard/Custom modes, all topbar editors, the complete 15-widget catalog, standby settings, browser updates, and every supported installer directory option.
* Automatic installer guide: documents ``-d``, ``--directory``, ``--directory=PATH``, a positional directory, ``DASHTICZ_INSTALL_DIR``, and ``--help``.

v3.21.0 (28-7-2026)
-------------------

Enhancements
~~~~~~~~~~~~

* Settings: the Update button is larger, with Beta/Main branch selection and **Update uitvoeren** shown beside it.
* Settings Widgets: category tiles for widget-related settings (including Weather provider groups and Clock type-specific defaults).
* Widget Editor / Clock: selecting a clock type shows the relevant options from the clock docs — size and scale for Basic/Hayman/Flip/Station; Flipclock ``showSeconds`` and ``clockFace``; Stationclock body, dial, hands, boss, and hand behavior. Values are saved on the clock block in ``CONFIG.js``.
* Widget catalog: additional widgets (security panel, public transport, traffic, 112/alarmmeldingen, camera, map, longfonds, moon, news) and OpenWeather display options (rain, description, wind, gust, icon set).
* Standby: standby screen settings available as a Settings tile.
* Settings → Weergave: background image uses the same pulldown as Standby (``BG_*`` labels for ``img/bg*`` files), with a **Pad/URL** field underneath for custom paths or full URLs. Standby uses the same pattern.
* Settings → Widgets → Clock: **Grootte** and **Schaal** apply as defaults; clocks (especially station clock) fit inside the device tile.
* Topbar: Dashticz logo is shown before the app title. The topbar clock is optional via Settings → Weergave (default off).
* Installation security: ``install.sh`` grants the web-server user write access only to ``custom/``. Application code and ``.git`` remain protected; the deprecated ``--git-update`` option is refused. When Settings → Update lacks permission, its hint now directs administrators to update from a shell as the checkout owner instead of making the entire checkout writable by the web server.

v3.20.4 (24-7-2026)
-------------------

Enhancements
~~~~~~~~~~~~

* Widget Editor: a puzzle-piece icon in the topbar opens a tile catalog for Weather (OpenWeather or Weather Underground), Garbage, Spotify, Sonarr, Clock, and ICS Calendar widgets. The clock widget supports Basic, Station, Flip, Hayman, and Mini clock variants. Selected widgets are stored in a separate managed section in ``custom/CONFIG.js`` and added to screen 1.
* Visual Layout Editor: an arrows icon has been added to the topbar. Generated device and widget blocks on screen 1 can be reordered and resized directly on the dashboard. The editor uses the same 12-column grid as the normal dashboard, so opening it keeps positions stable. Blocks visibly move to their new position while dragging and can also be dropped in empty grid space. A red minus button at the bottom-left removes a tile from the saved layout. Width snaps to the 12-column grid, height snaps in 10-pixel steps, and the size label is shown at the bottom-right. **Save** persists the mixed device/widget order to ``custom/CONFIG.js``; the Device Editor uses that same visual order. **Cancel** or Escape restores the original layout.
* Topbar: editor, settings, and fullscreen icons now show a description on hover.

* Device Editor: a plus icon has been added to the topbar (left of the layout and settings icons). Clicking it opens a modal that lists all Domoticz devices currently shown in Dashticz, and provides a dropdown to select additional Domoticz devices and add them with the **+** button. Each listed device has a **−** button to remove it from Dashticz; numeric device IDs are now removed correctly instead of being recreated as ``Device IDX`` entries. The removed device is restored to the "Add device" dropdown. Added/remaining devices are saved to ``custom/CONFIG.js`` as named ``blocks[...]`` entries grouped into ``columns[de_colN]`` definitions (up to 4 blocks per column), and ``screens[1]`` is created or extended automatically. Requires PHP to be installed.
* First-run setup: the topbar auto-hide time now defaults to 5 seconds.
* Modern Dark: selector dropdowns now use the same larger touch target and font size as selector buttons.
* Settings: the legacy automatic-device, favorites, hidden-device, room-plan, RGB colorpicker, and colorpicker-scale controls have been removed from the visible settings menu. Their internal defaults remain available for backward compatibility.
* Screens: ``buildDefaultScreens`` is only called when ``auto_positioning`` is enabled, preventing automatic device injection on a fresh install.

Fixes
~~~~~

* Widget Weather: Weather Underground now uses its legacy renderer, while OpenWeather displays a visible loading or missing-API-key state instead of an empty area.
* Device Editor save: ``managedDevices`` is now initialised from **all** devices currently shown in Dashticz (previously it only read from the ``device_editor`` column, so the list was always empty on first use and nothing was written to CONFIG.js).
* Device Editor save: blocks are now written as proper named ``blocks['Name'] = {idx, …}`` entries with grouped columns and a ``screens[1]`` initialisation; previously only a raw IDX array was written to a single ``columns['device_editor']`` entry and ``screens[1]`` was never created on a fresh CONFIG.js.
* Device Editor remove: restoring a removed device back into the ``available[]`` array so that subsequent **+** dropdown rows correctly include it.

v3.20.3 (20-7-2026)
-------------------

Enhancements
~~~~~~~~~~~~

* Docker: Migrated to a PHP 8.3-FPM Alpine + Nginx based image, plus a ``docker-compose.yaml`` (contributed by jgaalen)

Code
~~~~~

* Makefile: Rewritten container management targets (contributed by jgaalen)

v3.20.2 (20-7-2026)
-------------------

Code
~~~~~

* Docs: Fixed remaining ``thermostat.js`` reference to ``tempcontrol.js`` (contributed by jgaalen)

v3.20.1 (20-7-2026)
-------------------

Enhancements
~~~~~~~~~~~~

* Garbage: Added HVC waste collection provider (contributed by me-processware)

v3.20.0 (20-7-2026)
-------------------

Enhancements
~~~~~~~~~~~~

* Merged MadPatrick fork: Bootstrap 5 compatibility, modernized build tooling (webpack/babel/sass upgrades) and a new optional "modern dark" theme

Code
~~~~~

* Build tooling moved to the ``build/`` folder (webpack, babel and prettier configs)

v3.14.1.5 (29-4-2025)
---------------------

Enhancements
~~~~~~~~~~~~

* Improved styling of blinds and thermostat buttons. See :ref:`blindsstyling`

Code
~~~~~

* Thermostat styling: CSS class for thermostat value renamed from ``.state`` to ``.value``
  
v3.14.1.4 (18-4-2025)
---------------------

Fixes
~~~~~~

* Fix for Logitech Media Server

v3.14.1.3 (17-4-2025)
---------------------

Fixes
~~~~~~

* Fix for default icons of a switch block

v3.14.1.2 (15-4-2025)
---------------------

Fixes
~~~~~~

* Some Domoticz blocks related fixes

Code
~~~~~

* First version of autotest
  
v3.14.1.1 (1-4-2025)
--------------------

Fixes
~~~~~~

* Fix for Domoticz device types Usage and Scale
* Fix for Domoticz subdevice numbering

v3.14.1 (24-3-2025)
-------------------

.. warning :: Some breaking changes. See :ref:`v3_14_1`

Enhancements
~~~~~~~~~~~~

Rework of Domoticz blocks, giving the following new parameters:

* ``values``: To define how (and which) subvalues of a device will be displayed. It's also possible to combine data from several devices in one block.
* ``multi_line``: Set to ``true`` to show all subvalues as multiple lines in one block
* ``single_line``: Set to ``true`` to show all subvalues on one line in one block
* ``showsubtitles``: To show the subtitles of subvalues. Two variants are supported: ``1`` and ``2``
* ``showvalues``: Array to indicate which subvalues of the device will be displayed (starting at ``1``)
* ``scale``: Multiplier for the data value
* ``decimals``: To set the number of decimals for the data value.
* ``unit``: Text to place behind the data value. 

See :ref:`dom_blockparameters` and :ref:`multiplevaluesblock`

v3.14.0 (23-2-2025)
-------------------

Beta version, same as v3.14

v3.14 (23-2-2025)
-----------------

Master version derived from v3.13.1. See below.

V3.13.1 (18-2-2025)
-------------------

Fixes
~~~~~~

* Garbage: Fix for recycleapp (BE)
* Fix for network errors resulting from undefined background image
* Fix: Remove text shadow for blocks without background
* Dials: remove off level for devices with hidden off level
* Weather: language for owm3
* Work-around for broken websocket with Domoticz 2024.7
* Weather: Fix for OWM3. (@meal)

V3.13.0 (14-7-2024)
-------------------

Beta version, derived from v3.13 master

V3.13 (14-7-2024)
-----------------

Same as v3.12.1 beta

V3.12.1 (14-7-2024)
-------------------

Enhancements
~~~~~~~~~~~~

* Use device name instead of device idx (undocumented)
* custom.js: New hook which will be called before first Dashticz render: ``beforeFirstRenderHook()``. See :ref:`beforefirstrenderhook`
* Styling: Add correct data-id to a Dashticz block consisting of multiple blocks. See :ref:`grouped_devices`
* World Air Quality Index: Support for the WAQI widgets have been added. See :ref:`waqi`
* publictransport: ``'drgl'`` as new provider, which will give bus and train departures in the Netherlands. See :ref:`drgl`
* Weather: Add support by display the weather forecast elements on multiple rows by setting the ``rows`` block parameter. See :ref:`weatherrows`
* Domoticz device block: Background image can be added. See :ref:`blockbackground`

Fixes
~~~~~~

* P1 block: Fix unit of first value (Nett Energy)
* Graph: Fix graph for switches (for Domoticz 2024.1 and higher)
* Calendar: Fix for showing a calendar block more than once
* Dial: Prevent error when device is not defined
* Dial: Fix updown dial (bug introduced by recent change)

V3.12.0 (26-1-2024)
-------------------

Beta version, derived from v3.12 master

V3.12 (26-1-2024)
-----------------

Roll-up of all v3.11.x beta changes,summarized below:

Enhancements
~~~~~~~~~~~~

* Google Maps: Coordinates for marker and destination can be set via Domoticz device. See :ref:`mapsdyncoord`
* Google Maps: New block parameter ``showmarker`` which can be used to hide the marker by setting this parameter to ``false``
* Dial: For a UpDown Setpoint dial with temperature you can swap the setpoint and temp values by setting the block parameter ``setpointfirst`` to ``true``
* Dial: Support for background images. See :ref:`dialbackground`
* Dial: Combine onoff switch with setpoint device now supported
* Dial: Default min and max values, and the unit (text behind the main value) are derived from the device information
* Dial: You now can set the min and max values for updown setpoint dial 
* Log: Change scroll behavior. While scrolling, window will not automatically scroll to end position when updating.
* Colorpicker: Size of colorpicker popup can now be scaled by setting block parameter ``colorpickerscale``. Type 2 only. See :ref:`colorpicker`
* RGBxx blocks: You can now open colorpicker popup instead of switching on/off by setting ``switchMode`` to ``'color'``.
* Domoticz authentication improvements, including oAuth2 support.


Fixes
~~~~~~

* Graph: Fix for Temp + Baro devices.
* Local build of documentation. See :ref:`documentation`
* Calendar: Fix for error when using eventClasses on empty events
* Dial: Fix for a needle with a custom setpoint: main value was replaced by the needle value
* Settings: Fix for save settings with setting containing a ' character
* Setpoint devices: Fix for new Domoticz setpoint devices (Domoticz build 15555)

V3.11.2 (26-1-2024)
-------------------

Enhancements
~~~~~~~~~~~~

* Google Maps: Coordinates for marker and destination can be set via Domoticz device. See :ref:`mapsdyncoord`
* Dial: For a UpDown Setpoint dial with temperature you can swap the setpoint and temp values by setting the block parameter ``setpointfirst`` to ``true``
* Dial: Support for background images. See :ref:`dialbackground`
* Dial: Combine onoff switch with setpoint device now supported
* Dial: Default min and max values, and the unit (text behind the main value) are derived from the device information
* Dial: You now can set the min and max values for updown setpoint dial 
* Log: Change scroll behavior. While scrolling, window will not automatically scroll to end position when updating.
* Colorpicker: Size of colorpicker popup can now be scaled by setting block parameter ``colorpickerscale``. Type 2 only. See :ref:`colorpicker`
* RGBxx blocks: You can now open colorpicker popup instead of switching on/off by setting ``switchMode`` to ``'color'``.

Fixes
~~~~~~

* Graph: Fix for Temp + Baro devices.
* Local build of documentation. See :ref:`documentation`
* Calendar: Fix for error when using eventClasses on empty events
* Dial: Fix for a needle with a custom setpoint: main value was replaced by the needle value
* Settings: Fix for save settings with setting containing a ' character

V3.11.1 (23-9-2023)
-------------------

Enhancements
~~~~~~~~~~~~

* Google Maps: New block parameter ``showmarker`` which can be used to hide the marker by setting this parameter to ``false``
* Domoticz authentication improvements, including oAuth2 support.

Fixes
~~~~~~

* Setpoint devices: Fix for new Domoticz setpoint devices (Domoticz build 15555)

V3.11.0 (8-9-2023)
------------------

Beta version, derived from v3.11 master

V3.11 (8-9-2023)
----------------

Roll-up of all v3.10.x beta changes,summarized below:

Enhancements
~~~~~~~~~~~~

* Google maps: Improved block, optionally showing traffic conditions and a route to a destination. See :ref:`googlemaps` 
* Weather: Add support for OWM free api. See :ref:`customweather`
* Weather: Support for OpenWeatherMap 3 API. See :ref:`owm3`. 
* Garbage: New generic garbage company ``afvalinfo`` covering 98% of The Netherlands. See :ref:`afvalinfo`
* Graph: Add filter option ``'todaytomorrow'`` to filter the graph data of today and tomorrow (to be used for dynamic energy pricing)
* Dial: New subtype options for P1smartmeter and energy devices to show power (Usage) instead of daily energy usage (TodayCounter). See :ref:`dialp1` and :ref:`dialenergy`.
* Garbage: New block parameter ``defaultGarbage`` to define which garbage type to use in case garbage type is unknown. (default: 'kerstboom') 

Fixes
~~~~~

* Domoticz: Login from trusted network without username.
* Domoticz: Support for Domoticz authentication for Domoticz version > 14708 (by mce35)
* Domoticz devices: Fix for ``setBlock`` functionality
* Dial: Update custom dial setpoint after Domoticz device update.
* Dial: Improve handling of Generic/kWh devices (by mce35)
* Dial: Fix for offset parameter wind dial
* Graph: Fix for changes in Domoticz API (2023.1, build 15330)
* Graph: Unit detection for Youless gas meter
* Garbage: Fix recycleapp (BE)
* Garbage: Uden, Maashorst now use DeAfvalApp
* Publictransport: Fix for OVAPI (SSL certificate expired)
* Debug: Fix some iOS 7 and 9 incompatibility

v3.10.9 (8-9-2023)
------------------

Fixes
~~~~~~

* Graph: Fix height computation.

v3.10.8 (5-9-2023)
------------------

Enhancements
~~~~~~~~~~~~~

* Google maps: Take actual traffic situation into account when computing optimal route.
* Google maps: Show refresh moment for map without route as well
* Selector switch: New block parameter ``sortOrder`` to sort selector switch options. See :ref:`dom_blockparameters` and :ref:`dialselector`
* Weather: Add support for OWM free api. See :ref:`customweather`
* Weather: Autodetect weather forecast provider. No need to set the ``provider`` block parameter anymore.

Fixes
~~~~~~

* Login from trusted network without username.
* Dial: Update custom dial setpoint after Domoticz device update.

v3.10.7 (15-6-2023)
-------------------

Enhancements
~~~~~~~~~~~~~

* Google maps: Improved block, optionally showing traffic conditions and a route to a destination. See :ref:`googlemaps` 

Fixes
~~~~~~

* Fix loading problems

v3.10.6 (11-6-2023)
-------------------

Code
~~~~~~

* Bump versions

v3.10.5 (6-6-2023)
------------------

Fixes
~~~~~

* Fix for additional changes in Domoticz API (2023.1, build 15327 and up)

v3.10.4 (4-6-2023)
------------------

Fixes
~~~~~

* Graph: Fix for changes in Domoticz API (2023.1, build 15330)

v3.10.3 (2-5-2023)
------------------

Enhancements
~~~~~~~~~~~~~

* Weather: Support for OpenWeatherMap 3 API. See :ref:`owm3`. 
* Garbage: New generic garbage company ``afvalinfo`` covering 98% of The Netherlands. See :ref:`afvalinfo`

Fixes
~~~~~

* Garbage: Fix recycleapp (BE)

v3.10.2 (19-2-2023)
-------------------

Enhancements
~~~~~~~~~~~~~

* Graph: Add filter option ``'todaytomorrow'`` to filter the graph data of today and tomorrow (to be used for dynamic energy pricing)
* Dial: New subtype options for P1smartmeter and energy devices to show power (Usage) instead of daily energy usage (TodayCounter). See :ref:`dialp1` and :ref:`dialenergy`.

Fixes
~~~~~

* Dial: Improve handling of Generic/kWh devices (by mce35)
* Debug: Fix some iOS 7 and 9 incompatibility
* Domoticz devices: Fix for ``setBlock`` functionality

v3.10.1 (28-1-2023)
-------------------

Enhancements
~~~~~~~~~~~~

* Garbage: New block parameter ``defaultGarbage`` to define which garbage type to use in case garbage type is unknown. (default: 'kerstboom') 

See :ref:`v3_10_1` for upgrade instructions in case you see unexpected kerstbomen as garbage collection types.

Fixes
~~~~~

* Dial: Fix for offset parameter wind dial
* Graph: Unit detection for Youless gas meter
* Garbage: Uden, Maashorst now use DeAfvalApp
* Domoticz: Support for Domoticz authentication for Domoticz version > 14708 (by mce35)

Code
~~~~

* Enhanced debug functionality

v3.10.0.1 (27-12-2022)
----------------------

Fixes
~~~~~

* Publictransport: Fix for OVAPI (SSL certificate expired)

v3.10.0 (27-12-2022)
--------------------

Beta version derived from v3.10 Master.

V3.10 (27-12-2022)
------------------

Roll-up of all v3.9.x beta changes,summarized below:

Enhancements
~~~~~~~~~~~~

* Dials: Add colored ring to dimmers in on state (optionally to blinds as well)
* Dials: Add 'delay' parameter to delay the updating of Up/Down percentage blinds.
* Dials: For RGB switches you can open the color selector popup by adding ``switchMode: 'color'`` to the block definition.
* Dials: Needle step size configurable via ``steps`` block parameter.
* Dials: For wind device, add block parameter ``subtype: 'windspeed'`` to use wind speed for needle position instead of wind direction.
* Dials: For wind device, add block parameter ``subtype: 'windgust'`` to use wind gust for needle position instead of wind direction.
* Dials : Up/down dials for Thermostats, Blinds and Dimmers. See :ref:`updowndial`
* Garbage: Added Maashorst (Uden, Volkel, Odiliapeel, Reek, Schaijk en Zeeland)
* Public transport: New block parameter ``show_direction`` to show bus line direction.
* Public transport: New block parameter ``lang`` to set language for search results (for ``irailbe`` only).
* Public Transport: New block parameter ``direction`` to filter on line direction number. See :ref:`publictransport`
* Weather: Added 'knmi' as weather forecast provider.
* Config: New config parameter 'use_hidden' to make use of Domoticz hidden devices as well.

Fixes
~~~~~

* Fixes in autoswipe timeout computations
* Swiper vertical scroll bar
* Selector switches: Hide title in case parameter ``hide_title`` is true, ``title`` is 0 or ``title`` is ''
* Switches: Fix textOn textOff block parameter for some switch types
* Blinds: Fix Open/Close in new Domoticz version (build>14535)
* Dials: Fix scaling parameter for computed values (NettUsage, NettCounterToday, NettCounter) for P1 Smart Meter
* Dials: Slightly bigger default size of dial. Set block parameter ``scale: 0.9`` to reduce the dial size.
* Dials: Fix min, max setpoint setting in CONFIG.js
* Dials: Translations for wind direction.
* Dials: Added translations for the EvoHome controller
* Graph: Remove total counter graph line for some dial types, only in case graphTypes and legend have not been defined.
* Calendar: Fix for opening Outlook calendar files
* Calendar: Fix styling for some events with customized styling
* Calendar: Fix start date (method:2, layout:2)
* Garbage: Fix for Circulus-Berkel
* Garbage: Fix for Purmerend, Suez, Blink
* Garbage: Uden (new URL, same as Maashorst)
* Public transport: Translations


V3.9.8 (27-12-2022)
-------------------

Enhancements
~~~~~~~~~~~~

* Dials: Add colored ring to dimmers in on state (optionally to blinds as well)

Fixes
~~~~~

* Dials: Fix scaling parameter for computed values (NettUsage, NettCounterToday, NettCounter) for P1 Smart Meter

V3.9.7 (8-12-2022)
------------------

Enhancements
~~~~~~~~~~~~

* Weather: Added 'knmi' as weather forecast provider.
* Dials: Add 'delay' parameter to delay the updating of Up/Down percentage blinds.
* COnfig: New config parameter 'use_hidden' to make use of Domoticz hidden devices as well.

Fixes
~~~~~

* Fix for opening Outlook calendar files

V3.9.6.1 (28-10-2022)
---------------------

Fixes
~~~~~

* Fixed incompatibility for IOS introduced with v3.9.6

V3.9.6 (18-10-2022)
-------------------

Fixes
~~~~~

* Selector switches: Hide title in case parameter ``hide_title`` is true, ``title`` is 0 or ``title`` is ''
* Calendar: Fix start date (method:2, layout:2)
* Switches: Fix textOn textOff block parameter for some switch types
* Fixes in autoswipe timeout computations
* Dial: Slightly bigger default size of dial. Set block parameter ``scale: 0.9`` to reduce the dial size.
* Graph: Remove total counter graph line for some dial types, only in case graphTypes and legend have not been defined.
* Garbage: Fix for Circulus-Berkel
* Blinds: Fix Open/Close in new Domoticz version (build>14535)

V3.9.5 (25-3-2022)
------------------

Enhancements
~~~~~~~~~~~~

* Dials: Translations for wind direction.

Fixes
~~~~~

* Rollback upgrade development environment to maintain iOS10 compatibility.

V3.9.4 (19-3-2022)
------------------

Enhancements
~~~~~~~~~~~~

* Dials: For RGB switches you can open the color selector popup by adding ``switchMode: 'color'`` to the block definition.
* Dials: Added translations for the EvoHome controller

Fixes
~~~~~~

* Swiper vertical scroll bar
* Calendar: Fix styling for some events with customized styling
* Rova: Re-enabled old API, since new API was not working on all systems (SSL related)

Code
~~~~

* [Prelim] Calendar: New ical module to parse calendar data. Should solve most calendar issues, especially related to recurring events. Select via ``method:2``

V3.9.3 (9-3-2022)
-----------------

Enhancements
~~~~~~~~~~~~

* Dial: Needle step size configurable via ``steps`` block parameter.
* Dial: For wind device, add block parameter ``subtype: 'windspeed'`` to use wind speed for needle position instead of wind direction.
* Dial: For wind device, add block parameter ``subtype: 'windgust'`` to use wind gust for needle position instead of wind direction.
* Dial: Up/down dials for Thermostats, Blinds and Dimmers. See :ref:`updowndial`
* Public Transport: New block parameter ``direction`` to filter on line direction number. See :ref:`publictransport`

Fixes
~~~~~~

* Public transport: Translations
* Dial: Fix min, max setpoint setting in CONFIG.js
* Garbage: Fix for Purmerend, Suez, Blink

V3.9.2 (27-2-2022)
------------------

Enhancements
~~~~~~~~~~~~

* Garbage: Added Maashorst (Uden, Volkel, Odiliapeel, Reek, Schaijk en Zeeland)
* Public transport: New block parameter ``show_direction`` to show bus line direction.
* Public transport: New block parameter ``lang`` to set language for search results (for ``irailbe`` only).

Fixes
~~~~~~

* Garbage: Uden (new URL, same as Maashorst)
* Garbage: Rova (for some zipcodes)

Code
~~~~

* Switched to worker-timers, to improve background refresh
* Prevent caching index.html
* Update caching behavior

V3.9.1 (13-2-2022)
------------------

Code
~~~~

* Update development dependencies
* Update FontAwesome, Popper, IRO and Swiper to latest versions

V3.9.0 (10-2-2022)
------------------

Beta version derived from v3.9 Master

v3.9 (10-2-2022)
----------------

Enhancements
~~~~~~~~~~~~

* Trafficinfo: Add block parameters ``showempty`` and ``showemptyroads`` to control what to show in case of no announcements. See :ref:`trafficinfo`

Fixes
~~~~~~

* Trafficinfo: Bug fixes (wrong road name if no announcements)
* P1 Smart Meter: Display NettUsage as default value (=Usage-Delivery)


v3.8.11 (28-1-2022)
-------------------

.. note:: Some changes in dial styling, especially dial font sizes.

Enhancements
~~~~~~~~~~~~

* New block type 'Door Lock Inverted'
* Dial: Selector menu can show title. See :ref:`dialselector`

v3.8.10 (23-1-2022)
-------------------

.. note:: Public Transport changed. See :ref:`publictransport`.
.. note:: Dial ring styling changed. See :ref:`v389`.

Enhancements
~~~~~~~~~~~~

* Special blocks: Add class ``empty`` in case the special block is empty. Applicable to alarmmeldingen, calendar, traffic, trafficinfo and train.
* Graph: Improvement in customized axes styling. See :ref:`xyaxesstyling`
* Publictransport: Added 'ovapi' and 'treinen' as providers.  Removed 9292, mobiliteit and VVS (non working APIs). Changed rendering. For all changes see :ref:`publictransport`.

Fixes
~~~~~~

* Changed dial styling for ring and blinds text. See :ref:`dialstyling`.
* Dial: P1 decimals configurable via decimals block parameter.
* Calendar: Fixed issues with some recurring events in ical modules (PHP5 as well as PHP7 version)

v3.8.9 (23-12-2021)
-------------------

.. note:: Your images in buttons now might scale to the full block width. This is a side effect of the fix of the moon scaling. Reduce the block width in case your image is too wide.

Enhancements
~~~~~~~~~~~~

* Dial: Support for blinds. See :ref:`dialblinds`
* Frame: Add block parameters ``scaletofit`` and ``aspectratio`` to automatically scale the frame content to the block width. See :ref:`Frames`

Fixes
~~~~~~

* Moon image scaling


v3.8.8 (17-12-2021)
-------------------

Fixes
~~~~~~

* Garbage: Recycleapp (BE)
* Dials: Fix for so called splitdial with 0 not at top. For instance: min=-10 and max=50
 
v3.8.7 (5-12-2021)
------------------

.. note:: Weather icons changed. See :ref:`weathericons`
.. note:: CSS styling for calendar events changed. See :ref:`eventClasses`   

Enhancements
~~~~~~~~~~~~

* Calendar: eventClasses block parameter to customize styling based on event description. See :ref:`eventClasses`
* Weather: New block parameter ``icons`` to set weather icons to 'line', 'linestatic', 'fill','static' or 'meteo'. See :ref:`weathericons`
* New upgrade scripts in Makefile (Documentation to be updated)
  
Fixes
~~~~~~

* Garbage: Recycleapp (BE), Avalex, Suez 


v3.8.6 (22-10-2021)
-------------------

Enhancements
~~~~~~~~~~~~

* Graphs: Now you can also display switch information in your graphs

Fixes
~~~~~~

* Graphs: Fixes in y-axes labeling

v3.8.5 (15-10-2021)
-------------------

Fixes
~~~~~~

* Make door lock switchable. 
* Garbage: Venlo (new website)
* Custom function getStatus will be called twice. Second time after block creation (fixed)
* Weather block: fixed rain rate in hourly forecast
* Graph: Fix for displaying energy values, for instance for P1 devices

v3.8.4 (13-8-2021)
------------------

Fixes
~~~~~~

* Calendar fixes (recurring events, multiple events on same moment)
* ANWB traffic info: Change API v1 to v2
* Garbage: Fix for Rova

v3.8.3 (29-5-2021)
------------------

Enhancements
~~~~~~~~~~~~

* Weather: Added layout 4 option. See :ref:`customweather`
* Weather: Colored icons (animated weather icons only). See :ref:`customweather` 
* Weather: show/hide wind dial and wind info, Wind as Beaufort, show/hide first forecast card

Fixes
~~~~~~

* Weather: Changed styling of current weather block (center the three parts)
* Weather: Fix styling of forecast block for white Dashticz template
* Merged changes from master v3.8.0.1 and v3.8.0.2

Code
~~~~~

* Bump Swiper.js from 5.4.5 to 6.4.2

v3.8.2 (24-4-2021)
------------------

.. note:: Breaking changes: New weather block.

Enhancements
~~~~~~~~~~~~

* Rewrite of the weather block. See :ref:`customweather`.
  

v3.8.1 (14-4-2021)
------------------

Enhancements
~~~~~~~~~~~~

* Change in auto swipe behavior. See :ref:`autoswipe`.

v3.8.0 (10-4-2021)
------------------

Enhancements
~~~~~~~~~~~~

* Auto slide timer configurable per screen via screen parameter ``auto_slide_page``

* Fix for columns without block parameter
* Fix for icon size for special blocks on screen width < 975 pixels

v3.8.0.2 (14-5-2021)
--------------------

Fixes
~~~~~

* Fix potential error in startup behavior

v3.8.0.1 (26-4-2021)
--------------------

Fixes
~~~~~~

* Standby: Prevent click to activate a Dashticz block while in standby

v3.8 (9-4-2021)
---------------

Master version derived from v3.7.7 Beta.

If your current Dashticz version is lower than v3.7.2 then before upgrading make a copy of custom/custom.css and custom/custom.js first!

See the upgrade instructions at v3.7.2 below.

v3.7.7 (8-4-2021)
-----------------


Fixes
~~~~~~

* Garbage: Repaired Area, EDG, Groningen, Meerlanden

Enhancements
~~~~~~~~~~~~

* P1 Smart Meter: Computed fields 'NettUsage', 'NettCounterToday' and 'NettCounter' which can be used as value in dials.
* Garbage: Set block parameter 'ignoressl' to true to disable https SSL checks.

Code
~~~~

* Update of the external npm modules
  
v3.7.6 (12-3-2021)
------------------

Enhancements
~~~~~~~~~~~~

.. note:: Breaking changes. See :ref:`v376` for update instuctions

* Several dial enhancements. See :ref:`dialvalues`
* Device hook: Function in custom.js which is called on every device update. See :ref:`devicehook`

Fixes
~~~~~~

* Blinds: Support textOn and textOff block parameters

v3.7.5 (28-2-2021)
------------------

Enhancements
~~~~~~~~~~~~

* OWM widgets. See :ref:`owmwidgets`

Fixes
~~~~~~

* Dials: Fix dimmer decimals
* Dials: Improved formatting
* Dials: Improved error handling
* Dials: Support setpoint for default dial

v3.7.4 (20-2-2021)
------------------

Fixes
~~~~~~

* Fix for Spotify block (removed the additional dummy block)
* Spotify: Improved playlist popup layout
* Improved error handling in PHP modules for calendar and garbage
* Dials: Resize disabled (to prevent size changes after first rendering)
* Garbage: block with company: 'ical' will now be detected correctly as Garbage block instead of Calendar
* Garbage: recycleapp.be
* Colorpicker: Add support for Hue RGBWW device by adding mode:1 block parameter

Enhancements
~~~~~~~~~~~~

* Dial: block parameter ``iconSwitch`` to set the fontawesome icon to use for an on/off switch
* Dials: Support added for text devices and for dials without device. 
* Dials: Text devices will be recognized correctly in default dial as well, meaning you can combine several text devices into one dial.
* Dials: Set number of decimals with ``decimals`` parameter
* Garbage will be sorted in the same order as ``garbage`` block parameter (or ``config['garbage']``)

v3.7.3 (24-1-2021)
------------------

.. note :: Make a backup of CONFIG.js, custom.css and custom.js

Code
~~~~

* Redesign internal block framework
* Removed old calendar block 'icalendar' and calendarurl config setting

Enhancements
~~~~~~~~~~~~

* Calendar: (New calendar block, layout 0 and 1 only) The class 'agenda-empty' is applied to the calendar block in case there are no appointments.
* Battery Level indicator for Domoticz devices. Battery icon will be displayed when the battery level is below ``batteryThreshold``. See :ref:`batterylevel`. 
* TV Guide: Block parameter ``layout`` has been added, to display the TV guide with/without channel name. See :ref:`tvguide`
* Graph: Block parameter ``labels`` has been added, to rename the device names that are used in groupByDevice graphs.

Fixes
~~~~~~

* Bugfix security panel lock screen default setting
* Show last update time when last_update is set as block parameter
* Graph: Fix for block parameter aggregate as array
* Calendar: Update icalparser for PHP8 compatibility


3.7.2 (27-12-2020)
------------------

.. note:: Update instructions.

I've removed custom/custom.css and custom/custom.js from the Dashticz repository,  because these are user configuration files, and should not be part of the Dashticz repository.

However, that means this update cannot be installed with ``git pull`` directly, because then git will report an error if you have modified one or both files.

To solve this, first make a backup of these two files::

  mv custom/custom.js custom/custom.js.bak
  mv custom/custom.css custom/custom.css.bak

In case you use the custom_2 folder, repeat these steps for that folder::

  mv custom_2/custom.js custom_2/custom.js.bak
  mv custom_2/custom.css custom_2/custom.css.bak

Then update to the latest version as usual::

  git pull

And restore your backups::

  mv custom/custom.js.bak custom/custom.js
  mv custom/custom.css.bak custom/custom.css

And for the custom_2 folder::

  mv custom_2/custom.js.bak custom_2/custom.js
  mv custom_2/custom.css.bak custom_2/custom.css

You only have to do this once: Next updates can be installed with a normal 'git pull'


Enhancements
~~~~~~~~~~~~

* Calendar: New block parameter ``emptytext`` to define the text to show where there are no calendar appointments. Only works for the new calendar block. See :ref:'newcalendar'
* Custom graph: aggregate parameter can be an array to specify different aggregation methods per data element. See :ref:`groupBy`
* Graph: New parameters ``axisRight`` to show the first Y axis on the right (default is ``false``), and ``axisAlternating`` to show Y axes alternating left/right (default: ``true``).
* Support for device (sub)type Managed Counter
* Flipclock: New block parameters showSeconds (true or false) and clockFace (12 or 24)
* Security panel: New block parameters ( ``decorate``, ``headerText``, ``footerText``, ``scale``). See :ref:`secpanel`

Fixes
~~~~~~

* Graph: Fix for data acquistion day graph gas device.
* Colorpicker: Some fixes in warm white/cold white color setting.
* Improved styling of modal popup windows.


3.7.1 (19-12-2020)
------------------

Enhancements
~~~~~~~~~~~~

* Graph: Enable graphs for Lux device type
* Popup window: Add ``newwindow: 5`` to open an url as image instead of iframe (doc to be updated)
* Clock: New Hayman clock. Add block 'haymanclock' to a column, or use ``type: 'haymanclock'`` in your block definition.
* Clock: New basicclock, which is the same as the normal clock, but then responsive. (scales with the width)
* Clock parameters: haymanclock, flipclock, stationclock and basicclock all support the block parameters ``size`` to set the width of the clock and the parameter ``scale`` to scale down the width with a relative factor (``scale: 0.6``)

3.7.0 (13-12-2020)
------------------

Code
~~~~~

* NPM update, code formatting

3.7 (13-12-2020)
----------------

Master version derived from 3.6.9 Beta

3.6.9 (10-12-2020)
------------------

Enhancements
~~~~~~~~~~~~

* Garbage: New garbage block parameter ``maxdays`` to set the number of days to show the garbage collection info (2 means today and tomorrow) 
* Stationclock: New block parameter ``size`` to set the size of the clock. See :ref:`stationclock`
* Stationclock: New configuration parameters. See :ref:`stationclock`

Fixes
~~~~~~

* Garbage: Fix DeAfvalApp (https instead of http)
* Garbage: Add avri as garbage company
* Garbage: add layout as block parameter. Use ``layout: 0`` to format the garbage rows as one string and ``layout: 1`` to use table layout.
* Garbage: Fix Afvalwijzer 2021 data
* Prevent :hover effect for touch devices

3.6.8 (27-11-2020)
------------------

Enhancements
~~~~~~~~~~~~

* Garbage: New providers Suez (Arnhem), Blink (Asten, Deurne, Gemert-Bakel, Heeze-Leende, Helmond, Laarbeek, Nuenen, Someren), Purmerend
* Garbage: New provider afvalstoffendienst
* Garbage: New provider GAD
* Colorpicker: Add support for WW dimmers (Philips Hue)
* Chart: For custom graphs you can define the icon to use for each graph button. See :ref:`custom_graph`
* Timegraph: New special block to define a moving time graph. See :ref:`timegraph`
* Garbage: Additional styling. See :ref:`garbage_styling`
* Garbage: New block parameter ``date_separator`` to configure the text between garbage type and date
* Garbage: Format as table. See :ref:`garbage_styling`

Fixes
~~~~~~

* Calendar: Add 'method:0' to your calendar block definition in case you experience issues with recurring events. Only works for the new calendar block. See :ref:'newcalendar'
* Fix for X10 security motion device.

3.6.7 (4-11-2020)
-----------------

Update of the Garbage module. See :ref:`garbage_upgrade` for upgrade information.

3.6.6 (30-10-2020)
------------------

Enhancements
~~~~~~~~~~~~

* Dashticz URL parameters. See :ref:`urlparameters`
* Dials: Set the block parameter ``animation`` to ``true`` or ``false`` to enable/disable dial animations.
* Add ``timeout`` CSS class to Domoticz devices in the timeout state. See :ref:`domoticzStyling`
 
Fixes
~~~~~~~

* Garbage: Fix for Mijnafvalwijzer on iOS
* Disable Dashticz refresh if `config['dashticz_refresh']` is 0
* Bugfix initialization code

3.6.5 (22-10-2020)
------------------

Fixes
~~~~~~~

* Button: ``newwindow: 3`` handling is fixed.
* Scenes: Switch always on
* Switched to an alternative server to provide the covid-19 data

Enhancements
~~~~~~~~~~~~

* Button, special blocks: Initiate the ``url`` parameter as POST request by setting ``newwindow: 4``
* Add support for Domoticz x10 security sensor
* Dial: Combine data from several devices. See :ref:'genericdial'

3.6.4 (6-10-2020)
-----------------

Fixes
~~~~~

* PV Output Temp device.
  
Update notes
~~~~~~~~~~~~

* The icon for PV Output blocks are not automatically set to 'fas fa-sun' anymore. You still can do this manually in a block definition. In a future version I'll improve the default settings for Domoticz device types.

3.6.3
-----

Enhancements
~~~~~~~~~~~~

* Set config setting ``security_panel_lock`` to ``2`` to activate security panel lock in 'Armed Home' mode as well.
* Dial type now enabled for most devices. See :ref:'genericdial'

Fixes
~~~~~

* Remove scroll bar of the modal security panel (security panel lock)
* New config setting ``use_cors`` to enable CORS proxy for OWM. Set to ``true`` on Android 4.4.2.
* Garbage: recycleapp

3.6.2
-----

Fixes
~~~~~

* Fix for graph issues in 3.6

3.6.1
-----

Enhancements
~~~~~~~~~~~~

* Custom HTML block. See :ref:`customhtml`

3.6.0
-----
Beta version, same as 3.6 master.

Code
~~~~~

* Update of the external js modules

3.6
---

Enhancements
~~~~~~~~~~~~

* New Dashticz config parameter 'swiper_touch_move' to disable/enable swiping the screen on touch
* Graph: The 'today' button now shows the full day data. The range 'day'still exists as well, which still can be used in custom graphs.
* Add support for device with subtype 'Current'
* Popup graphs enabled by default for most block types. To disable a popup graph, add ``graph: false`` to the block definition.

Code
~~~~~

* Update FontAwesome to 5.14.0

Fixes
~~~~~

  * Camera block 
  * Garbage: Ophaalkalender (BE) doesn't work anymore. It has been replaced by recycleapp.
  * Security panel home symbol.
  * Garbage: Meerlanden switched to ximmio as garbage data provider
  * Garbage: Fixed method to retrieve data from mijnafvalwijzer
  * Fixed use_favorites config setting. Changed default to false, meaning all devices will be available for Dashticz.
  * Remove CORS for OWM data

3.5.2
-----

Enhancements
~~~~~~~~~~~~

* New colorpicker for RGB devices, including support for whites. The ``no_rgb`` setting is absolete. See :ref:`colorpicker`

Fixes
~~~~~

* Fix for Omrin garbage provider
* Fix for Venlo garbage provider

Code
~~~~~

* Update to jquery 3.5.1

3.5.1
-----

Enhancements
  * Domoticz textblocks, traffic, trafficinfo, longfonds and public transport now support the block parameters ``url``, ``newwindow``, ``forcerefresh`` and ``password`` giving it the same behavior as a button if you want to open an url on click.

Fixes
  * Change traffic info provider for traffic block

3.5.0
-----

Same as 3.5 Master

3.5
---

New master release derived from 3.4.10 beta.

See the release notes for the beta releases below for all changes.

3.4.10 (7-6-2020)
-----------------

Enhancements
  * Japanese language support (preliminary)
  * Improved Camera block . See :ref:`cameras`

Fixes
  * Stop called twice for Blinds stop button
  * Improve Dial representation on Android devices
  * Improved graph groupBy function

3.4.9.1 (26-5-2020)
-------------------
Fixes
  * Several bug fixes

3.4.9 (25-5-2020)
-----------------

Fixes
  * Improved number formatting for graph header and tooltip. See :ref:`graphNumberFormat`
  * Block definition with custom keys: consistency in block selection for subdevices, CSS class application and function names in custom.js. This may result in a breaking change. See :ref:`v349`

3.4.8 (20-5-2020)
-----------------

Enhancements
  * Improved trafficinfo layout

Fixes
  * IE11 support
  * iOS9 support

Code
  * Standardized formatting of source code
  * Removed eslint warnings (first batch)  

3.4.7 (18-5-2020)
-----------------

Enhancements
  * Support for Dials. See :ref:`dial`

Fixes
  * Refresh of graph while in standby

3.4.6 (13-5-2020)
-----------------

Enhancements
  * Enable graphs for Voltage and Distance devices
  * Parameter ``timeformat`` to configure time format for 'alarmmeldingen'. See :ref:`customalarmmeldingen`
  * TV guide (Dutch: tvgids) made clickable
  * More options to customize the graph header. See :ref:`customheader`

Fixes
  * Fix for ANWB Traffic Info (new API)
  * Fix for recurring calendar events (older than 3 year, without end date)

3.4.5 (23-4-2020)
-----------------

Fixes
  * Garbage: Cure moved to 'mijnafvalwijzer'
  * Synchronization Domoticz security panel state
  * Bug fix popup chart refresh

3.4.4 (18-4-2020)
-----------------

Enhancements
  * Add 'Current' Domoticz device type.
  * Improved security panel. See <todo>

Fixes
  * Fix for refresh of Scenes/Groups and some temperature sensors

3.4.3 (9-4-2020)
----------------

Enhancements
  * New calendar layout. See :ref:'newcalendar'

Fixes
  * Group/scene status refresh
  * Unit parameter, which can be used for formatting the value of some Domoticz devices. See :ref:`formatting`

3.4.2 (3-4-2020)
----------------

Enhancements
  * Add dewpoint block for TempHumBar devices
  * Corona block type
  * Custom header for graph blocks. See :ref:`customheader`
  * Camera block. See :ref:`cameras`

Fixes
  * Calendar recurring events (experimental)

Internal
  * Refactoring blocktypes

3.4.1
-----

.. note:: Breaking changes. See :ref:`v341` for update instuctions

Redesign
  * Domoticz blocks: inline blocks. Use ``idx`` as parameter in your block definition to indicate the block is a domoticz device. See :ref:`v341`

Enhancements
  * Support for showing a graph more than once on the dashboard.
  * Support for RGBWZ devices
  * Omrin garbage company
  * Calendar: Optionally display start time only by setting ``startonly`` block parameter
  * New block parameter ``password`` to password protect switches, buttons, thermostats, sliders.
  * Filter parameter for the news block. Define as block parameter. Example:
    
  ::  

      blocks['my_news'] {
        feed: 'http://www.nu.nl/rss/Algemeen',
        filter : '5 items',  // to only show the 5 latest news items, or:
        filter: '2 days',    // to only show news items of the last 2 days, or:
        filter: '1 month',   // to only show news items from last month
      }

  * New special block: alarmmeldingen (Dutch). See :ref:`customalarmmeldingen`
  * Update other blocks from ``custom.js`` functions by calling ``Dashticz.setBlock``. See :ref:`setblock`

Fixes
  * Requests to Domoticz will not be send via a websocket connection (not reliable)
  * Fix for Evo devices
  * Improved the height adjustment of a news block with inline images
  * Fix for updating devices via ``getStatus_idx`` in ``custom.js``
  * Fix for initial update of block defined by ``getBlock_<idx>()`` in ``custom.js``

3.4.0 (8-2-2020)
----------------

Enhancements
  * Websocket interface for Domoticz version > 4.11000 to receive instant device updates. See :ref:`websocket`
  * The News block will show the inline images. By setting the news block parameter 'showimages: false' the inline images will be hidden.  See :ref:`newsconfig`
  * graph and multigraph have been combined into the same graph block. See :ref:`dom_graphs`.

In case you update from 3.3.5 beta: The parameter ``multigraphTypes`` has been replaced by ``graphTypes``

Optimizations
  * Dashticz will only receive the updates for devices that changed since the previous update. This will increase responsiveness. In the previous version Dashticz received all device info at every update (default 5 second cycle).



3.3.5 (28-1-2020)
-----------------

Fixes
  * Garbage Uden
  * Restored PHP5 compatible ical library next to the PHP7 library.
    The PHP5 library is selected automatically on systems with PHP version lower than 7.1.
    The PHP5 library doesn't show yearly recurring events correctly.

3.3.4 (22-1-2020)
-----------------

Enhancements:
  * Multigraph functionality. See :ref:`dom_graphs`.

3.3.3.1 (4-2-2020)
------------------

Fixes
  * Garbage Uden
  * Reenabled PHP5 calendar module

3.3.3 (22-1-2020)
-----------------

Fixes
  * New PHP ical library to solve issue with recurring events. Note: PHP 7.1 or higher is required.

3.3.2 (18-1-2020)
-----------------
Master version derived from 3.3.1 beta.

If you are upgrading from a previous master version please read :ref:`v320`.

Additional fixes
  * Fix standby screen in case of single screen.

3.3.1 (13-1-2020)
-----------------

Enhancements
  * Complete dimmer block is clickable (not just the icon)

Fixes
  * Multiple stationclocks
  * Background fill complete screen in case of single screen
  * Add dimmer for RGBWWZ devices
  * TwenteMilieu garbage collection
  * Bar-afvalbeheer garbage collection (for Barendrecht, Rhoon). Use 'barafvalbeheer' as garbage_company.

3.3.0 (5-1-2020)
----------------

Enhancements
  * Evohome support. See :ref:`Evohome`

Fixes
  * Improved error handling
  * Improved handling of chart data
  * Almere garbage
  * Login screen background image

3.2.1 (10-12-2019)
------------------

Enhancements
  * Addition of special block 'secpanel' which adds a Domoticz like security panel. See :ref:`secpanel`

Fixes
  * Swiper transition effect
  * Update to latest jQuery version to solve security alert

3.2.0
-----------

.. warning :: Breaking changes

Main change:
  * Standardization of the html template for special blocks. See :ref:`v320`

Other changes:
  * Enable swiper for mobile devices
  * Update to swiper 5.2.0. Added the config parameters ``vertical_scroll`` and ``enable_swiper`` to control swiping and scrolling behavior. See :ref:`ConfigParams`
  * Bundle most external dependencies (webpack, babel, package.json)

Fixes
  * Calendar: Improved handling for recurring events
  * Blinds: Fix for custom icons

3.1.2 (26-10-2019)
------------------

Enhancements
  * Improved calendar layout for full day events. Added timezone adjust parameters.

Fixes
  * Fix for loading Dashticz without external network
  * Load Sonarr images via CORS proxy

3.1.1 (15-10-2019)
------------------

Enhancements
  * Show calendar with table formatting by setting blockparameter ``calFormat:1``. See :ref:'calTable'
  * Session Time Out option
  
Fixes
  * Graph for barometer device
  * Almere garbage provider
  * Wind speed unit interpretation in case of non default Domoticz setting
  * Protect parameter for dimmers.
  * Removal of ES6 dependency (introduced by the graph update)

Upgrading from earlier versions:

buttons:
  Use the btnimage parameter instead of the image parameter.
  The parameter ``isimage`` is not used anymore.

3.1.0 (18-9-2019)
-----------------

Enhancements
  * New config setting ``'start_page'`` to set Dashticz start page number
  * New parameter ``'scrollbars'`` to set scrollbars in frame. See :ref:`Frames`
  * New graph module. It's not completely backwards compatible. Especialy styling will be different. See :ref:`dom_graphs`

Fixes
  * Faster initial display of the Dashticz dashboard.

3.0.6 (28-8-2019)
-----------------
Enhancements
  * OpenWeatherMap module: support for using the city id as city name
  * Icon/image options for blocktitles

Fixes
  * Docker PHP timezone
  * News update in standby
  * Robustness install script and makefile
  * Auto restart docker container after reboot
  * Documentation updates (Thanks to HansieNL)

3.0.5 (4-8-2019)
------------------
  * Update of documentation.
  * Improvements in the automatic installation script.

3.0.4 (1-8-2019)
------------------
Main changes:
  * New Domoticz Github location: https://github.com/Dashticz/dashticz
  * New graph options to set the graph appearance. See :ref:`dom_graphs`.

Fixes:
  * OWM Weather layout
  
3.0.3 (20-7-2019)
-----------------
Main changes:
  * Fixed the broken Spotify module
  * Improved layout (icon size for certain screen widths)

3.0.2 (19-7-2019)
-----------------
Main changes:
  * New block parameters (textOn, textOff, imageOn, imageOff, iconOn, iconOff) to control the display of block text, icons and images depending on the device state.

3.0.1 (25-6-2019)
-----------------

Main changes (thanks to Steven):
  * New special block: Traffic information based on providers, ANWB is the first one. See :ref:`trafficinfo`.
  * Additional filter options for the public transport module. See :ref:`publictransport`. 

Fixes:
  * Update of the installation script. See :ref:`AutomaticInstall`

3.0.0 (13-6-2019)
-----------------
This is the first Dashticz v3 release.

Main change: New Domoticz Github location: https://github.com/dashticzv3/dashticz_v3

New functionality:

* Change in ``forcerefresh`` parameter of a button to support cheap Chinese webcams.
* Support for TempBaro device
* Sizing the y-axis of the graph to relevant data
* Adding possibility to draw graph data for Qubino ZMNHTDx Smart meter
* Add bar graph type option.
* Streamplayer: Add class when in playing state to enable styling via custom.css
* Radio streaming image (radio-streaming.png)

Fixes:

* Make index2.html consistent with index.html
* Streamplayer error handling

2.5.9 (11-3-2019)
------------------
New functionality:

* Caching prevention mechanism also applied to button popup frame (``forcerefresh`` parameter)
* Added Air Quality as graph type (and CO2 as graph property)
* Support of RGB dimmers (RGBW and RGBWW dimmers were supported already)
* Added confirmation option for switches (See ``confirmation`` parameter in Domoticz blocks)

Small fix:

* TwenteMilieu garbage pickup dates


2.5.8 (8-3-2019)
----------------
Small fixes:

* Prevent caching of the version info.

2.5.6 and 2.5.7
---------------

* Graph improvements. See :ref:`dom_graphs` for usage description. 

  * Selection of values you want to show in a graph via the graphTypes parameter. See :ref:`dom_blockparameters`.
  * Support for the ``title`` and ``width`` parameter in a graph block.

* Additional mechanism to prevent caching of images in a button via the ``forcerefresh`` parameter. See :ref:`forcerefresh`.

* Change background color for active 'slide' button. See :ref:`slidebutton`.

* Flash on change. See  :ref:`Flashonchange`.
  
  If you have defined the flash parameter for a device-block, then the block will flash on change.
  The formatting of the flash can be modified via the class ``.blockchange`` in your ``custom.css``.

  The parameter ``config['blink_color']`` is (temporarily?) not used anymore.
  (reason: the apply background mechanism didn't work for non-touch devices)

* Improved layout of blinds
* Update of Romanian language
* Update to FontAwesome 5.7.2
* Fix for some RFX meters (incl. water meter)
