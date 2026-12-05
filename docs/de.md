# Owlet

Owlet Smart Sock: Herzfrequenz, Sauerstoff, Bewegung und Batterie in Gladys.

## Installation

Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen. Suchen Sie **Owlet** und klicken Sie auf **Installieren**. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Reiter **Konfiguration** und tragen Sie E-Mail und Passwort Ihrer Owlet-Care-App sowie die Region ein (**Europa**, wenn Ihr Konto in der europäischen App erstellt wurde, sonst **Welt**). Mit **Owlet-Konto testen** prüfen Sie die Angaben. Owlet-Monitore haben keine lokale Schnittstelle: Die Daten laufen über die Owlet-Cloud (nur Cloud-Transport) und werden standardmäßig jede Minute aktualisiert. Ihr Passwort wird von Gladys gespeichert und nie in die Logs geschrieben.

## Geräte

Jede Socke Ihres Kontos erscheint als Gerät mit: Herzfrequenz, Sauerstoffsättigung, Bewegung, Batterie und Ladestatus der Socke, Socke verbunden (am Fuß) und einem Schalter **Basisstation** zum Ein- und Ausschalten der Basis. Herzfrequenz und Sauerstoff werden nur veröffentlicht, solange die Socke am Fuß ist.

## Szenen und Dashboards

**Auslöser**: _Owlet-Alarm_ (hohe oder niedrige Herzfrequenz, niedriger oder kritischer Sauerstoff, schwache Batterie, Socke getrennt... mit den Variablen `alert`, `heart_rate`, `oxygen`) und _Socke an- oder ausgezogen_. **Aktionen**: _Socke jetzt auslesen_ (Ausgaben: Herzfrequenz, Sauerstoff, Batterie, Socke verbunden) und _Basisstation ein- oder ausschalten_. **Widget**: _Owlet-Socke_ mit Herzfrequenz, Sauerstoff und Batterie live, dem Status von Socke und Basis und einer Aktualisieren-Schaltfläche; wählen Sie die Socke in den Widget-Einstellungen.

## Hilfe

Diese Integration ist kein Medizinprodukt und ersetzt niemals die direkte Aufsicht über Ihr Baby. Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-owlet/issues).
