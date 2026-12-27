Log
===

Dashticz can write errors and actions to a log file on the server: ``custom/logs/dashticz.log``.

What is logged
--------------

- ``error``: JavaScript errors, unhandled promise rejections, failed requests, errors of the PHP bridges (also when a bridge answers with an error message) ``console.error`` messages, every notification that a widget or Dashticz shows on screen (the yellow message bar) and widgets that do not work (``[Toon] Unable to reach the Toon``).
- ``warning``: notifications of widgets that are not an error, for example a message of a HomeConnect appliance (``[HomeConnect] Washer: Drip tray full``), doors or windows open, and the messages in the yellow message bar. Shown in orange. The level ``warning`` includes ``error``.
- ``action``: a widget that fetches information (``Fetched [openweathermap.org]: https://api.openweathermap.org/data/3.0/onecall``, once per address per 5 minutes, without query values or keys), switching devices (Domoticz commands that change something; reading data is only logged at debug) and saving settings, layouts, devices or configurations. A saved configuration is always logged, whatever the level, per changed setting or block with the old and new value (``Saved Device Config (CONFIG.js) - block device_492: width was 3, now 4``); passwords, tokens and keys are hidden.
- ``debug``: a detail line per fetch of a widget (``Fetch detail [lms]: vendor/dashticz/lms/ POST 200 85 ms, 1200 bytes``), ``console.warn`` messages, internal Dashticz messages and the loaded settings that have no default.

Level
-----

Open Settings -> Log, or add ``logLevel`` to ``CONFIG.js``::

    config['logLevel'] = 'action'; // off, error (default), warning, action or debug

Viewing the log
---------------

Settings -> Log shows the newest entries, with a filter per level, a download button and a button to clear the log.

Good to know
------------

- The log rotates at 1 MB and keeps three older files.
- Passwords, tokens, API keys and ``user:password@`` parts of URLs are masked before they are stored.
- The same message is logged only once per 5 minutes, and the browser can write at most 200 lines per minute.
- The folder ``custom/logs`` must be writable by the web server. It is never served to browsers (``.htaccess`` for Apache, ``docker/default.conf`` for nginx; add the same block to your own nginx configuration).
