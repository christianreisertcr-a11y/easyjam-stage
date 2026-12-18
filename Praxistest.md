# EasyJam Stage 0.4.0 · Praxistest und Prüfbericht

Lokaler Build **262aeeaa3f821289** vom 18.12.2026. Die Vorversion 0.3.9 blieb separat erhalten.

## Bedienung

**Import.** [Ablauf und Grenzen auf älteren iPads](README.md). Meldungen zu leeren Rückgaben, fehlenden Pfaden, nicht geladenen Dateien und Lesefehlern ergänzt. Die Diagnose unter Einstellungen nennt die aktuelle Browsererkennung und die letzte Auswahl dieser Sitzung. Importiert wird weiterhin auf einer Arbeitskopie mit Vergleich der Datenbankrevision, Rücksicherung und gemeinsamer Transaktion. Bei reinen Nummernänderungen mit identischem Inhalt entfällt die einzelne Inhaltsfrage. Erst die Übersicht bestätigen. Fehlerhafte Eingaben, fehlende Pfade oder ein Abbruch sollen keine persönlichen Daten verändern.

**Auto-Scroll.** In Live auf **↓ Auto** tippen und starten. Minus und Plus ändern das Tempo in Schritten von zehn Prozent. Pause, Weiter und manuelles Verschieben funktionieren während des Songs. Das Schließen der Leiste lässt die Bewegung weiterlaufen. Die aktive Auto-Taste pausiert und öffnet die Leiste wieder. Beim Wechsel stoppt die Bewegung. Der Faktor wird je lokalem Songeintrag gespeichert. Die Basis ist Live-BPM, dann Song-BPM, ersatzweise 100 BPM. Bei 120 BPM und 100 Prozent bewegt sich das Blatt um 15 CSS-Pixel pro Sekunde. Die Berechnung verwendet die Zeit zwischen Animationsbildern und behält Bruchteile von Pixeln. Sie folgt keinen Liedzeilen. Eingebettete PDF-Viewer steuern ihr eigenes Scrollen. Automatisch laufen Text- und Bildblätter, sofern sie länger als die Anzeige sind.

**Akkorde.** Unter Einstellungen oder in der Auto-Leiste aktivieren und ausblenden. Die Einstellung gilt lokal für alle Text- und RTF-Songs. Die Originaldaten bleiben erhalten. Die Erkennung verwendet musikalischen Kontext, deutsche und englische Notennamen, Erweiterungen, Schrägstriche und eckige Klammern. Reine Akkordzeilen fallen weg. Hinweise wie „Pause“, „Fill“, „dum dum“ und Wiederholungen bleiben stehen. Wörter wie „Am“ und „Es“ sind kontextabhängig. Mehrdeutige Zeilen können falsch erkannt werden. Bei Bildern oder PDF-Seiten lassen sich Akkorde nicht isoliert ausblenden.

**Tab-Upload.** Ein oder mehrere Bilder, TXT, RTF oder PDFs auswählen. Bei unterstütztem Ordnerzugriff können Sammlungen als Verzeichnis geöffnet werden. Eindeutige normalisierte Namen werden direkt zugeordnet. Bei unklaren Zuordnungen oder vorhandenen Tab-Blöcken erscheint die Prüfung. Für PDF-Sammlungen müssen die Überschriften als lesbarer PDF-Text vorliegen. Bilder und Scans ohne Textschicht brauchen bei Bedarf eine manuelle Zuordnung.

**Optionale Bildlesung.** Im Tab-Editor unter einem Bild **Bild als Text-Tab lesen** wählen. Das Bild und den korrigierbaren Entwurf vergleichen. **Als neuen Tab ergänzen** fügt einen separaten Block hinter dem Bild ein. Es wird kein Bild hochgeladen. Die Erkennung schätzt den Spaltenabstand aus Strichen und vergleicht Zeichenformen mit lokal gerenderten Schriftmustern. Sie verarbeitet helle und dunkle Hintergründe, Ziffern, Saiten und häufige Spielzeichen. Unsichere Treffer können als ? oder als falsches Zeichen erscheinen. Gut geeignet sind eng zugeschnittene, gerade Monospace-Tabs. Durchgehende Notenlinien, zusammengedrückte Zeichen, grafische Notation und Fotos sind problematisch. Das Arbeitsbild wird auf maximal 1.800 × 2.400 und insgesamt ca. 2,3 Megapixel begrenzt. Es werden höchstens 96 Zeilen und 261 Spalten ausgewertet. Das Laden des Originals benötigt zusätzlich Speicher.

## Klick

In Live **♩ → Klick & Songwechsel** öffnen. Das alte Signal bleibt Standard. **Bühnenpegel** nur bewusst bei niedrigem Startpegel einschalten. Ein laufender Klick endet beim Umschalten. Betonte und normale Schläge getrennt einstellen. **Pegeltest** spielt acht Klicks bei 120 BPM im 4/4-Takt über denselben Audioweg. Er endet automatisch oder per Stopp. Dafür „Nur visuell“ ausschalten.

Der AudioWorklet erzeugt ein Monosignal mit Hüllkurve. Im bisherigen Modus tragen die Pegelfaktoren 0,85 für die Eins und 0,56 für normale Schläge sowie die sehr kurze Abklingphase zum niedrigen Effektivpegel bei. Der neue Modus verwendet eine höhere Aussteuerung bis 0,92, neue Frequenzen, längeres Ausschwingen und eine weiche Endphase. Die Lautstärke bleibt ein eigener geglätteter Gain vor dem Ausgang. Unterteilungen liegen im neuen Modus bei halbem Normalpegel. Der Audiotakt bleibt an die Sampleposition gekoppelt.

Messung des erzeugten Monosignals bei 48 kHz, je 250 ms einschließlich Stille, Master 100 Prozent, Akzent 100 und Normal 85. Werte in dBFS, Änderung in dB. Im bisherigen Modus ergab sich bei diesen Einstellungen derselbe Ausgang wie in 0.3.9.

| Klang | Schlag | Spitze alt → Bühne | RMS alt → Bühne | RMS-Zuwachs |
|---|---|---|---|---|
| Holz | normal | −8,7 → −2,8 | −32,8 → −20,2 | +12,6 |
| Holz | betont | −4,0 → −1,3 | −28,9 → −18,7 | +10,2 |
| Ping | normal | −6,2 → −2,4 | −27,2 → −17,3 | +10,0 |
| Ping | betont | −2,5 → −1,0 | −23,6 → −15,9 | +7,8 |
| Tick | normal | −9,7 → −2,5 | −35,3 → −20,2 | +15,1 |
| Tick | betont | −5,7 → −1,1 | −31,7 → −18,7 | +12,9 |

Keine digitale Übersteuerung in diesen Messungen. Der RMS-Zuwachs misst weder die subjektive Lautheit noch den Pegel an eurem analogen Eingang. Eine Ursache des Grundrauschens wurde nicht nachgewiesen. Es wurde keine Rauschunterdrückung ergänzt.

## Tests und Grenzen

- Chrome 158 und Playwright-WebKit 27.2 unter Windows mit lokalem Pages-Unterpfad. Beide prüfen Upgrade 0.3.9 auf 0.4.0 samt bestätigtem Tempo, Zoom, Stiftpunkten, Notizen und Offline-Neustart. Geräteinterne Dateien-Dialoge und iCloud wurden nicht ferngesteuert.
- 216 Songs, 22 Sets, 164 CSV-Zeilen und 200 zugeordnete Dateien mit Tempo. Ordnerpfade in WebKit simuliert. ZIP mit CSV im neuen Unterordner, beschädigte Archive, Abbruch, bestehende Reihenfolge, Wiederherstellung, Tab-Sammlungen, Handschrift, PDF-Export, Speicherfehler und Konflikte zwischen Fenstern geprüft.
- Zusätzliche Browserfälle für fehlende Pfade, simulierte Ordnerübergabe per Drag-and-drop, private Notizen beim Bandexport, erneuten Import und Änderung einer Dateinummer. Der große Banddatei-Test lädt den Stand mit 216 Dateien in eine bereits bestehende Testbibliothek. Scrollen, Pause, Songwechsel, Akkordfilter, Speicherung nach Neustart und Bild-zu-Text-Übernahme geprüft. Die synthetische Bildprobe mit sechs Monospace-Zeilen enthielt Ziffern, einen zweistelligen Bund und Hammer-on. Sie ist kein Genauigkeitsnachweis für beliebige Screenshots.
- Browsergrößen 390 × 844 und 844 × 390 sowie 768 und 1024 Pixel Breite. Keine Aussage über die systemeigene Tastatur oder die Safe Areas echter Geräte.
- Chrome prüft zusätzlich einen unvollständigen und einen vollständigen Folge-Build, die Audio-Unterbrechung und den Acht-Schlag-Test. Windows-WebKit bietet hier kein AudioContext. Geprüft wurden dort der visuelle Ersatz und die Fehlermeldung. Je 30 Minuten Prozessorsimulation bei 44,1 und 48 kHz ergaben 12.330 Klicks und maximal rund ein Sample Abweichung.
- Die Installation validiert SHA-256 und JavaScript-MIME-Typen. Downloads erhalten ein Zeitlimit. Vor Freigabe über den Update-Button prüft der wartende Worker den Cache erneut. Alte funktionierende Installationen bleiben bei einem fehlgeschlagenen Download aktiv. Die Offline-Prüfung unterscheidet App- und PDF-Bereitschaft. Für ältere WebKit-Versionen sind Promise.withResolvers und die Initialisierung der PDF-Module angepasst. Ein gelöschter Browser-Speicher oder eine defekte Systemverbindung lässt sich dadurch nicht verhindern. Persönliche Backups bleiben wichtig.
- Die im Bericht genannten Videos lagen nicht vor. Die geschilderten Zertifikatsprobleme wurden keiner App-Ursache zugeschrieben.

## Nächste Probe

- [ ] Auf jedem Gerät Backup sichern. In Safari und in der installierten App die tatsächlich verwendete Version und den vorhandenen Datenbestand prüfen.
- [ ] Auf 15.8 und 17.7 Dateien im Split View öffnen und den Ordner auf die Fläche ziehen. Bei fehlenden Pfaden die Banddatei wählen. Auf 18.4 oder neuer die direkte Auswahl mit dem geteilten iCloud-Ordner testen. Version und Diagnose notieren.
- [ ] Einen Song in iCloud ändern. Im Set nur diese Datei aktualisieren. Notizen und Tabs kontrollieren. Danach den BPM-Ordner und eine geänderte Nummerierung testen.
- [ ] Offline neu starten. Scrolltempo, manuelle Eingriffe, Akkorde und einen eigenen Tab-Screenshot im Hoch- und Querformat ausprobieren.
- [ ] Pegeltest zunächst leise starten. Alten und neuen Modus am gleichen Adapter und Mischpulteingang vergleichen. Input-Gain, Clipping-Anzeige und Rauschen bei gleicher wahrgenommener Lautstärke vergleichen. Mit dem gewünschten In-Ear-Routing eine vollständige Setlänge testen. Unterbrechungen, Wiederanlauf und Stopp prüfen.

## Tests wiederholen

Node.js, Playwright, Chrome und Playwright-WebKit sowie daneben 0.3.9 und das private Testmaterial werden benötigt. In PowerShell im Projektordner ausführen.

~~~powershell
node build.cjs
node tests/levels.cjs
node tests/timing.cjs
node tests/upgrade.cjs
$env:STAGE_CSV = (Resolve-Path ../EasyJam-BPM.csv).Path
node tests/browser.cjs
$env:STAGE_TEMPO = "1"
node tests/browser.cjs
$env:STAGE_TEMPO = $null
$env:STAGE_PRACTICE = "1"
$env:STAGE_FIXTURE = (Resolve-Path ../EasyJam-Band-Teststand.json).Path
node tests/browser.cjs
$env:STAGE_PRACTICE = $null
$env:STAGE_FIXTURE = $null
$env:STAGE_CSV = $null
~~~

