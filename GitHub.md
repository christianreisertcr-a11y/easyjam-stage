# EasyJam Stage 0.4.2 auf GitHub Pages

1. Vor dem Update auf jedem iPad unter **Einstellungen → Backup exportieren** ein eigenes Backup sichern.
2. In GitHub Desktop das bestehende Repository wählen und **Repository → Show in Explorer** öffnen.
3. Das Pages-ZIP entpacken und seinen Inhalt direkt in den vorhandenen Ordner **docs** kopieren. Gleichnamige Dateien ersetzen. Danach muss **docs/index.html** direkt erreichbar sein. Den Ordner **.git**, den Branch und die bisherige Pages-Adresse beibehalten. Wer auch Tests und Dokumentation versioniert, kann stattdessen den Inhalt des vollständigen Projekts in das Repository kopieren.
4. Unter **Changes** kontrollieren, dass **docs/sw.js** und die neuen App-Dateien enthalten sind. Keine Songs, Testdaten, CSVs, Importdateien, Backups oder ZIPs einchecken. Die Datei docs/manifest.json gehört zur App.
5. Die beiden Texte unten verwenden, **Commit to main** und **Push origin** wählen, sofern main der bisherige Branch ist. Die bisherige Pages-Quelle beibehalten, bei diesem Aufbau üblicherweise **main → /docs**.
6. Nach erfolgreichem Deployment in der bisherigen App **Einstellungen → App-Update prüfen** antippen. Sobald die neue Version bereitsteht, erneut antippen. Versionsnummer und „Offline bereit“ prüfen. Bei Problemen keine Websitedaten löschen.

## Summary

~~~text
EasyJam Stage 0.4.2 – Tab-Vergleich beim Upload, eigene Sets und Scrollmenü
~~~

## Description

~~~text
- Beim Import identische Tab-Ausschnitte überspringen und ähnliche Bilder gesammelt vergleichen.
- PDF-Schnitte an Leerzeilen ausrichten und reine Songüberschriften überspringen.
- Mehrere Saitengruppen in der Texterkennung getrennt anzeigen.
- Songs aus der durchsuchbaren Bibliothek zu Sets hinzufügen und unabhängig entfernen.
- Scrolltempo und Vorlauf bündeln, Akkorde nur live schalten und den Datei-Export hervorheben.
- Lokale Daten nach Backup-Angebot und Sicherheitsabfrage zurücksetzen.
~~~
