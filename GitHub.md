# Veröffentlichung über GitHub Desktop

Vor dem Update auf jedem Gerät unter Backup exportieren ein persönliches JSON sichern. Die 0.4.0 legt diese Funktion unter Einstellungen ab.

1. In GitHub Desktop das bestehende Repository auswählen. **Repository → Show in Explorer** öffnen.
2. Den Inhalt des Projektordners **EasyJam_Stage_0.4.0** in das Repository kopieren und gleichnamige Dateien ersetzen. Der Pfad im Repository bleibt **docs/index.html**. Keine weitere Versionsebene einziehen. Den versteckten Git-Ordner beibehalten.
3. In **Changes** kontrollieren, dass die neuen Dateien **docs/band.js**, **docs/player.js**, **docs/reader.js**, die aktualisierten PDF-Module und **docs/sw.js** dabei sind. Keine privaten JSON-, CSV-, Song-, Tab- oder Testdateien hochladen. Das separate Pages-ZIP enthält ausschließlich den Inhalt von docs. Bei Verwendung dieses ZIPs die entpackten Dateien direkt in docs legen.
4. Texte unten einfügen, den Commit auf dem bisherigen Pages-Branch erstellen und nach dem eigenen Test **Push origin** wählen. Bestehende Pages-Quelle und URL beibehalten. Bei der üblichen Einrichtung ist die Quelle **Deploy from a branch → main → /docs**.
5. Nach dem Deployment in 0.3.9 **App-Update prüfen** antippen und neu starten. Ab 0.4.0 steht die Updateprüfung unter **Einstellungen**. Erst nach „Offline bereit“ Gerät offline schalten und den Start nochmals prüfen.

## Summary

~~~text
EasyJam Stage 0.4.0 – Ordnerimport, Auto-Scroll, Tab-OCR und Bühnenklick
~~~

## Description

~~~text
Hauptordner laden fasst Erstimport und Aktualisierung zusammen.
Banddatei, Ordner-Drop und Einzeldateien ergänzen den Import auf älteren iPads.
EasyJam-BPM.csv wird auch unter „Protokolle für WebApp“ erkannt.
Tab-Upload verarbeitet Text, Screenshots und PDF-Sammlungen.
Lokale Tab-Texterkennung mit Korrekturvorschau und Erhalt des Originals ergänzt.
Akkorderkennung, optionales Ausblenden und BPM-basiertes Scrollen ergänzt.
Bühnenpegel mit getrennten Akzentreglern und Acht-Schlag-Pegeltest ergänzt.
Mobile Bedienung, Offline-Prüfung und Update-Absicherung verbessert.

Die direkte Ordnerauswahl auf iOS setzt Safari 18.4 oder neuer voraus.
Browser- und Timingtests durchgeführt. Apple-Geräte und Mischpult noch praktisch prüfen.
~~~

Optionaler Release-Tag **v0.4.0** und Titel **EasyJam Stage 0.4.0**. GitHub Pages benötigt dafür kein separates Release.

