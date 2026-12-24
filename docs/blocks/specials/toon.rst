.. _toon :

Toon
====

The Toon widget shows the sensors and controls of a Toon thermostat, as the
Domoticz Toon plugin creates them. The data comes from Domoticz: the devices of
the hardware whose name contains "Toon" are found automatically, so there is
nothing to choose.

It shows the room temperature, the thermostat setpoint with - and + buttons,
the boiler pressure, boiler state and modulation (with a bar), the scene
buttons, the program info and a summer mode button. A device that does not
exist is not shown.

Add the widget via the Screen Editor: "Add items" -> Widgets -> Thermostat.

Data source
-----------

In the widget settings (cog icon) the setting "Data source" has two choices:

- **Domoticz (automatic)**: the default, as described above.
- **Dashticz (direct connection)**: Dashticz asks the Toon itself, through the
  local API of the rooted Toon (the same API the Domoticz Toon plugin uses).
  Domoticz is not needed. Not every Toon reports every value: a part without
  data is not shown. The summer mode is not available with this source.

.. list-table::
  :header-rows: 1
  :widths: 5 30
  :class: tight-table

  * - Parameter
    - Description
  * - toonsource
    - ``'domoticz'`` (default) or ``'dashticz'``.
  * - toonhost
    - IP address of the Toon (source ``'dashticz'``).
  * - toonport
    - Port of the Toon. Default ``80``.
  * - toonpoll
    - Refresh interval in seconds (5-600). Default ``30``.

Widget type: Toon, Thermostat or Pellet stove
---------------------------------------------

In the widget settings (cog icon) the push buttons "Type" choose what the tile
is:

- **Toon** (default): as described above. Nothing has to be chosen.
- **Thermostat**: any thermostat. You choose the Domoticz devices (idx) of the
  current temperature, the setpoint (shown with - and + buttons) and
  optionally the humidity, the boiler mode, the modulation, a status (text)
  and a selector switch (for example the mode, shown as buttons). The setpoint
  can also be a selector switch with the temperatures as levels (for example
  ``20.0 °C``); the - and + buttons then select the next level. The tile has the
  same layout as the Toon tile. When no humidity
  device is chosen, the humidity of a ``Temp + Humidity`` temperature device
  is shown.
- **Pellet stove**: a pellet stove. You choose the devices (idx) of the
  current temperature, the setpoint, the power switch (button), the status
  (text), the power level (a selector switch is shown as buttons, a dimmer with
  - and +), the exhaust temperature and the amount of pellets. A part without
  device is not shown.

- **Heatit Z-TRM3**: a Heatit Z-TRM3 floor thermostat (as the Z-Wave JS to MQTT
  gateway creates its devices in Domoticz). You choose the devices (idx) of the
  room temperature (``Ruimte temp``), the setpoint, the floor temperature
  (``Grond Temp``), the climate mode, the heating state (``Modus``, for example
  ``idle``) and the power usage (watt). A part without device is not shown.

A chosen idx that does not exist is not replaced by another device.

For the thermostat, pellet stove and Heatit tiles the icon of the tile can
follow the state of the status device (or else the power switch or the heating
state): set ``imageOn`` and ``imageOff`` (a file in the img folder, for example
``custom/stove.png``) or ``iconOn`` and ``iconOff`` (an icon class). The state
is off when the status is ``Off``, ``idle``, ``standby`` or ``stopped``.
The tile icon itself is always shown active; set ``toondim: true`` to dim it
while the state is off.

.. code-block:: javascript

  blocks['livingroom_thermostat'] = {
    title: 'Living room',
    icon: 'fas fa-temperature-half',
    toonmode: 'info',
    toontype: 'thermostat',
    toonroom: 420,       // thermometer device
    toonsetpoint: 421,   // setpoint device
    toonhumidity: 422,   // optional humidity device
    toonboiler: 423,     // optional boiler mode device
    toonmodulation: 424  // optional modulation device
  };

  blocks['bathroom_floor'] = {
    title: 'Bathroom',
    toonmode: 'info',
    toontype: 'heatit',
    toonroom: 1330,      // room temperature
    toonsetpoint: 1327,  // setpoint
    toonfloor: 335,      // floor temperature
    toonclimate: 1325,   // climate mode
    toonstate: 1326,     // heating state
    toonusage: 1332      // power usage (watt)
  };

  blocks['pellet_stove'] = {
    title: 'Pellet stove',
    toonmode: 'info',
    toontype: 'pellet',
    toonroom: 430,       // temperature
    toonsetpoint: 431,   // setpoint
    toonpower: 432,      // on/off switch
    toonstatus: 433,     // status (text device)
    toonlevel: 434,      // power level (selector or dimmer)
    toonexhaust: 435,    // exhaust temperature
    toonfuel: 436        // pellets
  };

The rows with extra information (humidity, floor temperature, status and so on)
have a small blue icon in front of the caption. You can change the color with
the CSS variable ``--toon-icon-color``.

Settings
--------

.. list-table::
  :header-rows: 1
  :widths: 5 30
  :class: tight-table

  * - Parameter
    - Description
  * - toonmode
    - Always ``'info'``. This makes the block a Toon tile.
  * - imageOn, imageOff, iconOn, iconOff
    - Optional icon or image of the tile while the status device is on or off (thermostat, pellet and heatit).
  * - toontype
    - ``'toon'`` (default), ``'thermostat'``, ``'pellet'`` or ``'heatit'``. A block without toontype that has chosen devices is a thermostat.
  * - toonroom
    - Domoticz idx of the current temperature device (thermostat, pellet and heatit).
  * - toonsetpoint
    - Domoticz idx of the setpoint device (thermostat, pellet and heatit).
  * - toonhumidity
    - Optional Domoticz idx of a humidity device (thermostat).
  * - toonboiler
    - Optional Domoticz idx of the boiler mode device (thermostat).
  * - toonmodulation
    - Optional Domoticz idx of the modulation device (thermostat).
  * - toonpower
    - Domoticz idx of the on/off switch of the stove (pellet).
  * - toonstatus
    - Domoticz idx of a status (text) device (thermostat and pellet).
  * - toonlevel
    - Domoticz idx of a selector switch, for example the mode of the thermostat, or the power level of a pellet stove (selector switch or dimmer).
  * - toonexhaust
    - Optional Domoticz idx of the exhaust temperature device (pellet).
  * - toonfuel
    - Optional Domoticz idx of a pellet amount device (pellet).
  * - toonfloor
    - Optional Domoticz idx of the floor temperature device (heatit).
  * - toonclimate
    - Optional Domoticz idx of the climate mode device (heatit).
  * - toonstate
    - Optional Domoticz idx of the heating state device (heatit).
  * - toonusage
    - Optional Domoticz idx of the power usage device (heatit).

Example
-------

.. code-block:: javascript

  blocks['toon_1'] = {
    title: 'Toon',
    icon: 'fas fa-temperature-half',
    toonmode: 'info'
  };
