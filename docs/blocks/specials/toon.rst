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

Using the tile for any thermostat
---------------------------------

By default the widget finds the devices of the Toon hardware by name. You can
also choose the devices yourself (data source Domoticz), so that the tile works
as a general thermostat tile for any thermometer, setpoint and humidity device
of Domoticz. In the widget settings (cog icon) enter the Domoticz idx of the
temperature device, the setpoint device and/or the humidity device. A part
without idx still uses the Toon device that is found automatically. A chosen
idx that does not exist is not replaced by another device.

The humidity is shown below the temperature. When no humidity device is chosen,
the humidity of a ``Temp + Humidity`` temperature device is shown.

.. code-block:: javascript

  blocks['livingroom_thermostat'] = {
    title: 'Living room',
    icon: 'fas fa-temperature-half',
    toonmode: 'info',
    toonroom: 420,       // thermometer device
    toonsetpoint: 421,   // setpoint device (shown with - and + buttons)
    toonhumidity: 422,   // optional humidity device
    toonboiler: 423,     // optional boiler mode device
    toonmodulation: 424  // optional modulation device
  };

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
  * - toonroom
    - Optional Domoticz idx of the temperature device, instead of the Toon device found by name.
  * - toonsetpoint
    - Optional Domoticz idx of the setpoint device, instead of the Toon device found by name.
  * - toonhumidity
    - Optional Domoticz idx of a humidity device. Shown below the temperature.
  * - toonboiler
    - Optional Domoticz idx of the boiler mode device, instead of the Toon device found by name.
  * - toonmodulation
    - Optional Domoticz idx of the modulation device, instead of the Toon device found by name.

Example
-------

.. code-block:: javascript

  blocks['toon_1'] = {
    title: 'Toon',
    icon: 'fas fa-temperature-half',
    toonmode: 'info'
  };
