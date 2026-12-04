// Fragendatenbank für SPANNE.
// Jede Frage: kategorie, frage, antwort, skala-min, skala-max, skala ('lin'|'log'), einheit, fakt, dezimalstellen
export const CATS = {
  wann:   { label: 'Wann?',       color: '#e4002b' },
  weit:   { label: 'Wie weit?',   color: '#0057b8' },
  viele:  { label: 'Wie viele?',  color: '#00875a' },
  gross:  { label: 'Wie groß?',   color: '#7a3cff' },
  teuer:  { label: 'Wie teuer?',  color: '#d35400' },
  lange:  { label: 'Wie lange?',  color: '#0b7285' },
  foto:   { label: 'Foto',        color: '#111111' },
  alt:    { label: 'Wie alt?',    color: '#6d4c41' },
  heiss:  { label: 'Wie heiß?',   color: '#c2185b' },
  schnell: { label: 'Wie schnell?', color: '#283593' },
  schwer:  { label: 'Wie schwer?',  color: '#455a64' },
  prozent: { label: 'Wie viel Prozent?', color: '#8a6d00' },
  oft:     { label: 'Wie oft?',     color: '#558b2f' },
  beliebt: { label: 'Wie beliebt?', color: '#6a1b9a' },
};
export const CAT_ORDER = ['wann', 'weit', 'viele', 'gross', 'teuer', 'lange'];
// Ab NEWCAT_START wechseln sich im Tagesrätsel acht Kategorien ab (vorher sechs, damit alte Tage gleich bleiben)
export const CAT_ORDER2 = [...CAT_ORDER, 'alt', 'heiss'];
export const NEWCAT_START = '2026-12-14';
// Alle Kategorien für Training, Live-Spiel und eigene Fragen (das Tagesrätsel wechselt weiter nur durch CAT_ORDER2)
export const CAT_ALL = [...CAT_ORDER2, 'schnell', 'schwer', 'prozent', 'oft', 'beliebt'];

const Q = (cat, q, a, min, max, scale, unit, fact, dec = 0) => ({ cat, q, a, min, max, scale, unit, fact, dec });
const Y = (q, a, min, max, fact) => Q('wann', q, a, min, max, 'lin', 'year', fact);

const RAW = [
  // ---------- WANN? ----------
  Y('In welchem Jahr fiel die Berliner Mauer?', 1989, 1900, 2026, 'Am 9. November 1989 öffneten sich die Grenzübergänge nach einer missverständlichen Pressekonferenz von Günter Schabowski.'),
  Y('Wann landeten die ersten Menschen auf dem Mond?', 1969, 1900, 2026, 'Neil Armstrong und Buzz Aldrin betraten am 20. Juli 1969 mit Apollo 11 den Mond.'),
  Y('Wann wurde Google gegründet?', 1998, 1950, 2026, 'Larry Page und Sergey Brin gründeten Google im September 1998 in einer Garage in Kalifornien.'),
  Y('Wann stellte Apple das erste iPhone vor?', 2007, 1980, 2026, 'Steve Jobs präsentierte es im Januar 2007 als „iPod, Telefon und Internet-Kommunikator“ in einem Gerät.'),
  Y('In welchem Jahr sank die Titanic?', 1912, 1800, 2000, 'Die Titanic kollidierte in der Nacht zum 15. April 1912 auf ihrer Jungfernfahrt mit einem Eisberg.'),
  Y('Wann erreichte Kolumbus Amerika?', 1492, 1000, 1800, 'Er landete am 12. Oktober 1492 auf einer Insel der Bahamas und glaubte, in Asien zu sein.'),
  Y('Wann wurde die Bastille in Paris gestürmt?', 1789, 1500, 1950, 'Der 14. Juli 1789 gilt als Beginn der Französischen Revolution und ist heute Nationalfeiertag.'),
  Y('Wann wurde der Eiffelturm eröffnet?', 1889, 1700, 2000, 'Er wurde zur Weltausstellung 1889 eröffnet und sollte eigentlich nach 20 Jahren wieder abgerissen werden.'),
  Y('Wann wurde das Euro-Bargeld eingeführt?', 2002, 1950, 2026, 'Am 1. Januar 2002 kamen Scheine und Münzen in Umlauf, als Buchgeld gab es den Euro schon seit 1999.'),
  Y('Wann fand die erste Fußball-Weltmeisterschaft statt?', 1930, 1850, 2026, 'Gastgeber Uruguay gewann 1930 auch gleich das Finale gegen Argentinien.'),
  Y('Wann erschien der erste Harry-Potter-Roman auf Englisch?', 1997, 1950, 2026, '„Harry Potter and the Philosopher’s Stone“ erschien im Juni 1997 mit einer Erstauflage von nur 500 Exemplaren.'),
  Y('Wann wurde das erste Video auf YouTube hochgeladen?', 2005, 1980, 2026, '„Me at the zoo“ zeigt Mitgründer Jawed Karim vor Elefanten im Zoo von San Diego.'),
  Y('Wann ereignete sich die Reaktorkatastrophe von Tschernobyl?', 1986, 1940, 2026, 'Am 26. April 1986 explodierte Block 4 während eines Sicherheitstests.'),
  Y('Wann zerstörte der Vesuv die Stadt Pompeji?', 79, -500, 1500, 'Der Ausbruch im Jahr 79 n. Chr. konservierte die Stadt unter Asche, bis sie im 18. Jahrhundert ausgegraben wurde.'),
  Y('Wann veröffentlichte Martin Luther seine 95 Thesen?', 1517, 1200, 1800, 'Der 31. Oktober 1517 gilt als Beginn der Reformation und ist heute Reformationstag.'),
  Y('Wann fanden die ersten Olympischen Spiele der Neuzeit statt?', 1896, 1700, 2000, 'Sie wurden 1896 in Athen ausgetragen, mit 241 Athleten aus 14 Ländern, alle männlich.'),
  Y('Wann gelang den Brüdern Wright der erste Motorflug?', 1903, 1800, 2000, 'Der erste Flug am 17. Dezember 1903 dauerte 12 Sekunden und war 37 Meter weit.'),
  Y('Wann entdeckte Alexander Fleming das Penicillin?', 1928, 1800, 2000, 'Er bemerkte, dass ein Schimmelpilz auf einer vergessenen Petrischale Bakterien abtötete.'),
  Y('Wann wurden die Vereinten Nationen gegründet?', 1945, 1850, 2026, 'Die UN-Charta trat am 24. Oktober 1945 in Kraft, damals mit 51 Gründungsmitgliedern.'),
  Y('Wann kam der erste „Star Wars“-Film ins Kino?', 1977, 1940, 2026, 'Der Film, der heute „Episode IV“ heißt, startete im Mai 1977 in den USA.'),
  Y('Wann wurde der erste Tweet abgesetzt?', 2006, 1980, 2026, 'Jack Dorsey schrieb am 21. März 2006: „just setting up my twttr“.'),
  Y('Wann wurde Facebook gegründet?', 2004, 1980, 2026, 'Mark Zuckerberg startete „TheFacebook“ im Februar 2004 als Netzwerk für Harvard-Studierende.'),
  Y('Wann lief die erste Tagesschau im Fernsehen?', 1952, 1900, 2026, 'Die erste Ausgabe wurde am 26. Dezember 1952 gesendet, damals nur drei Mal pro Woche.'),
  Y('Wann wurde Karl der Große zum Kaiser gekrönt?', 800, 0, 1500, 'Papst Leo III. krönte ihn am Weihnachtstag des Jahres 800 in Rom.'),
  Y('Wann wurde die Magna Carta besiegelt?', 1215, 800, 1800, 'König Johann von England musste 1215 seinen Baronen Rechte zusichern, ein Meilenstein der Verfassungsgeschichte.'),
  Y('Wann meldete Carl Benz sein Automobil zum Patent an?', 1886, 1750, 2000, 'Das Patent DRP 37435 für den „Benz Patent-Motorwagen Nummer 1“ gilt als Geburtsurkunde des Autos.'),
  Y('Wann erhielt Alexander Graham Bell sein Patent für das Telefon?', 1876, 1750, 2000, 'Er reichte seinen Antrag am selben Tag ein wie sein Konkurrent Elisha Gray.'),
  Y('Wann wurde der Kölner Dom fertiggestellt?', 1880, 1200, 2000, 'Nach über 600 Jahren Bauzeit feierte man 1880 die Vollendung, kurz war er das höchste Gebäude der Welt.'),
  Y('Wann wurde die Unabhängigkeitserklärung der USA unterzeichnet?', 1776, 1500, 1950, 'Der 4. Juli 1776 ist bis heute der Nationalfeiertag der Vereinigten Staaten.'),
  Y('Wann fand die Schlacht bei Waterloo statt?', 1815, 1600, 1950, 'Napoleons endgültige Niederlage am 18. Juni 1815 beendete seine „Herrschaft der Hundert Tage“.'),
  Y('Wann erschien das erste Album der Beatles?', 1963, 1940, 2026, '„Please Please Me“ wurde im Februar 1963 an einem einzigen Tag aufgenommen.'),
  Y('Wann ging Wikipedia online?', 2001, 1980, 2026, 'Die englische Wikipedia startete am 15. Januar 2001, die deutsche folgte zwei Monate später.'),
  Y('Wann erschien die Vollversion von Minecraft?', 2011, 1990, 2026, 'Version 1.0 kam im November 2011, inzwischen ist es eines der meistverkauften Spiele aller Zeiten.'),
  Y('Wann starb Wolfgang Amadeus Mozart?', 1791, 1600, 1950, 'Er starb mit nur 35 Jahren in Wien, sein Requiem blieb unvollendet.'),
  Y('Wann wurde Albert Einstein geboren?', 1879, 1750, 2000, 'Er kam am 14. März 1879 in Ulm zur Welt.'),
  Y('Wann gelang die erste Herztransplantation?', 1967, 1900, 2026, 'Christiaan Barnard verpflanzte im Dezember 1967 in Kapstadt erstmals ein menschliches Herz.'),
  Y('Wann wurde die Berliner Mauer gebaut?', 1961, 1900, 2026, 'In der Nacht zum 13. August 1961 begann die DDR, die Sektorengrenze abzuriegeln.'),
  Y('Wann eroberten die Osmanen Konstantinopel?', 1453, 1000, 1800, 'Der Fall der Stadt 1453 beendete das Byzantinische Reich nach über 1000 Jahren.'),
  Y('Wann wurde Julius Caesar ermordet?', -44, -500, 500, 'An den Iden des März 44 v. Chr. erstachen ihn Senatoren um Brutus und Cassius.'),
  Y('Wann ungefähr wurde die Cheops-Pyramide gebaut?', -2560, -5000, 0, 'Sie wurde um 2560 v. Chr. fertiggestellt und war fast 4000 Jahre das höchste Bauwerk der Welt.'),
  Y('Wann lief die erste „Sendung mit der Maus“?', 1971, 1940, 2026, 'Im März 1971 startete sie noch als „Lach- und Sachgeschichten“.'),
  Y('Wann fand das erste Oktoberfest statt?', 1810, 1600, 2000, 'Anlass war die Hochzeit von Kronprinz Ludwig mit Therese von Sachsen-Hildburghausen, daher „Theresienwiese“.'),
  Y('Wann wurde Amazon gegründet?', 1994, 1970, 2026, 'Jeff Bezos startete 1994 als Online-Buchhandlung, ursprünglich unter dem Namen „Cadabra“.'),
  Y('Wann wurde ChatGPT veröffentlicht?', 2022, 1990, 2026, 'OpenAI stellte es am 30. November 2022 vor, nach fünf Tagen hatte es eine Million Nutzer.'),
  Y('Wann flog Juri Gagarin als erster Mensch ins All?', 1961, 1900, 2026, 'Sein Flug mit Wostok 1 am 12. April 1961 dauerte 108 Minuten.'),
  Y('Wann wurde das Bauhaus gegründet?', 1919, 1850, 2026, 'Walter Gropius gründete die Kunstschule 1919 in Weimar.'),
  Y('Wann fand das erste „Rock am Ring“ statt?', 1985, 1950, 2026, 'Das erste Festival 1985 am Nürburgring lief unter anderem mit U2 und Joe Cocker.'),
  Y('Wann führte Deutschland die fünfstelligen Postleitzahlen ein?', 1993, 1950, 2026, 'Seit dem 1. Juli 1993 gelten sie, nötig geworden durch die Wiedervereinigung.'),
  Y('Wann kam der erste Gameboy auf den Markt?', 1989, 1970, 2026, 'Nintendo brachte ihn 1989 heraus, zusammen mit dem Spiel Tetris.'),
  Y('Wann wurde die erste E-Mail verschickt?', 1971, 1940, 2026, 'Ray Tomlinson schickte sie 1971 im ARPANET und führte dabei das @-Zeichen ein.'),

  // ---------- WIE WEIT? ----------
  Q('weit', 'Wie weit ist es per Luftlinie von Berlin nach München?', 504, 10, 5000, 'log', 'km', 'Mit dem Auto sind es etwa 585 km, der ICE schafft die Strecke in rund vier Stunden.'),
  Q('weit', 'Wie weit ist es per Luftlinie von Berlin nach New York?', 6385, 100, 40000, 'log', 'km', 'Ein Nonstop-Flug dauert etwa 8,5 bis 9 Stunden.'),
  Q('weit', 'Wie weit ist es per Luftlinie von Hamburg nach Rom?', 1307, 50, 20000, 'log', 'km', 'Mit dem Auto sind es über die Alpen rund 1.700 km.'),
  Q('weit', 'Wie lang ist der Erdumfang am Äquator?', 40075, 1000, 1000000, 'log', 'km', 'Schon Eratosthenes schätzte ihn um 240 v. Chr. erstaunlich genau mit Hilfe von Schatten.'),
  Q('weit', 'Wie weit ist der Mond im Durchschnitt von der Erde entfernt?', 384400, 1000, 10000000, 'log', 'km', 'Licht braucht für die Strecke etwa 1,3 Sekunden, und der Mond entfernt sich jedes Jahr um rund 3,8 cm.'),
  Q('weit', 'Wie lang ist der Rhein?', 1233, 50, 20000, 'log', 'km', 'Er fließt durch sechs Länder, von den Schweizer Alpen bis zur Nordsee.'),
  Q('weit', 'Wie lang ist die Donau?', 2850, 50, 20000, 'log', 'km', 'Sie durchfließt zehn Länder, mehr als jeder andere Fluss der Welt.'),
  Q('weit', 'Wie lang ist der Nil?', 6650, 100, 40000, 'log', 'km', 'Ob Nil oder Amazonas der längste Fluss ist, hängt davon ab, wo man die Quelle ansetzt.'),
  Q('weit', 'Wie weit ist es per Luftlinie von Paris nach Madrid?', 1054, 50, 20000, 'log', 'km', 'Der Flug dauert ungefähr zwei Stunden.'),
  Q('weit', 'Wie weit ist es per Luftlinie von London nach Sydney?', 16990, 500, 100000, 'log', 'km', 'Seit 2018 gibt es Nonstop-Flüge von Perth nach London, Sydney soll folgen.'),
  Q('weit', 'Wie weit ist es per Luftlinie von Frankfurt nach Tokio?', 9360, 100, 100000, 'log', 'km', 'Wegen des russischen Luftraums fliegen viele Maschinen heute deutlich längere Umwege.'),
  Q('weit', 'In welcher Höhe umkreist die ISS die Erde?', 400, 1, 100000, 'log', 'km', 'Sie rast mit etwa 28.000 km/h um die Erde und sieht 16 Sonnenaufgänge pro Tag.'),
  Q('weit', 'Wie lang ist das deutsche Autobahnnetz insgesamt?', 13200, 100, 1000000, 'log', 'km', 'Es gehört zu den dichtesten Autobahnnetzen der Welt.'),
  Q('weit', 'Wie groß ist der Durchmesser der Erde?', 12742, 100, 1000000, 'log', 'km', 'Wegen der Abplattung ist sie an den Polen etwa 43 km schmaler als am Äquator.'),
  Q('weit', 'Wie lang sind alle Abschnitte der Chinesischen Mauer zusammen?', 21196, 100, 1000000, 'log', 'km', 'Diese Zahl stammt aus einer offiziellen chinesischen Vermessung von 2012.'),
  Q('weit', 'Wie weit ist es per Luftlinie von Wien nach Zürich?', 593, 10, 10000, 'log', 'km', 'Mit dem Nachtzug Nightjet dauert die Fahrt rund zehn Stunden.'),
  Q('weit', 'Wie lang ist ein Marathon?', 42.195, 1, 1000, 'log', 'km', 'Die krumme Länge stammt von den Olympischen Spielen 1908 in London, damit das Ziel vor der Königsloge lag.', 3),
  Q('weit', 'Wie lang ist der Eurotunnel unter dem Ärmelkanal?', 50.5, 1, 1000, 'log', 'km', 'Davon verlaufen etwa 38 km unter Wasser, mehr als bei jedem anderen Tunnel der Welt.', 1),
  Q('weit', 'Wie breit ist die Straße von Gibraltar an ihrer engsten Stelle?', 14, 0.5, 1000, 'log', 'km', 'Bei klarem Wetter sieht man von Spanien aus die Berge Marokkos.'),
  Q('weit', 'Wie weit ist die Sonne von der Erde entfernt?', 149.6, 0.1, 100000, 'log', 'Mio. km', 'Diese Strecke heißt „Astronomische Einheit“ und ist das Maß für Entfernungen im Sonnensystem.', 1),
  Q('weit', 'Wie lang ist die Elbe?', 1094, 50, 20000, 'log', 'km', 'Sie entspringt im Riesengebirge in Tschechien und mündet bei Cuxhaven in die Nordsee.'),
  Q('weit', 'Wie weit ist es per Luftlinie von Berlin nach Peking?', 7360, 100, 100000, 'log', 'km', 'Die Transsibirische Eisenbahn von Moskau nach Peking ist fast 8000 km lang.'),
  Q('weit', 'Wie weit ist es per Luftlinie von Lissabon nach Moskau?', 3910, 100, 50000, 'log', 'km', 'Das ist ungefähr die Breite Europas von West nach Ost.'),
  Q('weit', 'Wie weit ist es per Luftlinie von Kapstadt nach Kairo?', 7240, 100, 100000, 'log', 'km', 'Die Strecke umfasst fast die gesamte Länge Afrikas.'),
  Q('weit', 'Wie weit ist der Mars im nächsten Punkt von der Erde entfernt?', 54.6, 1, 100000, 'log', 'Mio. km', 'Im fernsten Punkt sind es über 400 Millionen km, deshalb gibt es nur alle 26 Monate gute Startfenster.', 1),

  // ---------- WIE VIELE? ----------
  Q('viele', 'Wie viele Menschen leben in Deutschland?', 83.6, 1, 10000, 'log', 'Mio.', 'Damit ist Deutschland das bevölkerungsreichste Land der EU (Stand 2024).', 1),
  Q('viele', 'Wie viele Menschen leben in Berlin?', 3.9, 0.1, 1000, 'log', 'Mio.', 'Berlin ist die größte Stadt der EU nach Einwohnern innerhalb der Stadtgrenzen.', 1),
  Q('viele', 'Wie viele Menschen leben auf der Erde?', 8.2, 0.1, 1000, 'log', 'Mrd.', 'Die Marke von 8 Milliarden wurde laut UN im November 2022 überschritten.', 1),
  Q('viele', 'Wie viele Mitgliedsstaaten haben die Vereinten Nationen?', 193, 1, 10000, 'log', '', 'Jüngstes Mitglied ist der Südsudan, der 2011 beitrat.'),
  Q('viele', 'Wie viele Knochen hat ein erwachsener Mensch?', 206, 1, 10000, 'log', '', 'Babys haben noch rund 300, viele davon wachsen später zusammen.'),
  Q('viele', 'Wie viele Menschen leben in der Metropolregion Tokio?', 37, 1, 1000, 'log', 'Mio.', 'Sie gilt als größte Metropolregion der Welt.'),
  Q('viele', 'Wie viele Tasten hat ein normales Klavier?', 88, 1, 10000, 'log', '', '52 weiße und 36 schwarze Tasten.'),
  Q('viele', 'Wie viele Menschen leben auf Island?', 390000, 1000, 100000000, 'log', '', 'Etwa zwei Drittel von ihnen leben im Großraum Reykjavík.'),
  Q('viele', 'Wie viele Sterne hat die Europaflagge?', 12, 1, 1000, 'log', '', 'Die Zahl steht für Vollkommenheit und hat nichts mit der Zahl der Mitgliedsstaaten zu tun.'),
  Q('viele', 'Wie oft schlägt ein menschliches Herz ungefähr pro Tag?', 100000, 100, 100000000, 'log', 'Mal', 'Über ein ganzes Leben kommen so etwa drei Milliarden Herzschläge zusammen.'),
  Q('viele', 'Wie viele Länder gibt es in Afrika?', 54, 1, 1000, 'log', '', 'Afrika hat mehr Staaten als jeder andere Kontinent.'),
  Q('viele', 'Wie viele Zähne hat ein vollständiges Erwachsenengebiss?', 32, 1, 1000, 'log', '', 'Darunter vier Weisheitszähne, die vielen Menschen aber gezogen werden oder gar nicht erst wachsen.'),
  Q('viele', 'Wie viele Sprachen werden weltweit gesprochen?', 7000, 10, 1000000, 'log', '', 'Etwa 40 % davon gelten als bedroht, oft sprechen sie nur noch wenige tausend Menschen.'),
  Q('viele', 'Wie viele Menschen leben in Liechtenstein?', 40000, 100, 10000000, 'log', '', 'Liechtenstein ist eines von zwei Ländern der Welt, die nur von Binnenländern umgeben sind.'),
  Q('viele', 'Wie viele Menschen leben in Indien?', 1.44, 0.01, 100, 'log', 'Mrd.', 'Indien hat China 2023 als bevölkerungsreichstes Land der Welt abgelöst.', 2),
  Q('viele', 'Wie viele verschiedene erste Züge hat Weiß beim Schach?', 20, 1, 10000, 'log', '', '16 Bauernzüge und 4 Springerzüge.'),
  Q('viele', 'Wie viele Zuschauer passen in den Dortmunder Signal Iduna Park?', 81365, 1000, 10000000, 'log', '', 'Die „Gelbe Wand“, die Südtribüne, ist mit rund 25.000 Plätzen die größte Stehplatztribüne Europas.'),
  Q('viele', 'Wie viele Menschen leben in Monaco?', 38000, 100, 10000000, 'log', '', 'Auf nur rund 2 km² ist Monaco der am dichtesten besiedelte Staat der Welt.'),
  Q('viele', 'Wie viele Knochen hat ein menschlicher Fuß?', 26, 1, 1000, 'log', '', 'Beide Füße zusammen machen fast ein Viertel aller Knochen im Körper aus.'),
  Q('viele', 'Wie viele chemische Elemente kennt man bisher?', 118, 1, 10000, 'log', '', 'Das letzte, Oganesson, wurde 2016 offiziell benannt.'),
  Q('viele', 'Wie viele EU-Länder bezahlen 2026 mit dem Euro?', 21, 1, 1000, 'log', '', 'Als jüngstes Land ist Bulgarien am 1. Januar 2026 beigetreten.'),
  Q('viele', 'Wie viele Stufen führen im Eiffelturm bis zur Spitze?', 1665, 10, 100000, 'log', '', 'Für Besucher sind die Treppen nur bis zur zweiten Etage geöffnet, das sind 674 Stufen.'),
  Q('viele', 'Wie viele Menschen leben in Australien?', 27, 0.1, 1000, 'log', 'Mio.', 'Damit leben dort weniger Menschen als in Nordrhein-Westfalen und Bayern zusammen.'),
  Q('viele', 'Wie viele Menschen leben in Kanada?', 41, 0.1, 1000, 'log', 'Mio.', 'Kanada ist das zweitgrößte Land der Welt, aber die meisten Menschen leben nahe der Grenze zu den USA.'),
  Q('viele', 'Wie viele Bitcoin bezahlte jemand 2010 für zwei Pizzen?', 10000, 1, 10000000, 'log', 'BTC', 'Der 22. Mai wird seitdem als „Bitcoin Pizza Day“ gefeiert, heute wären die Pizzen Hunderte Millionen Euro wert.'),
  Q('viele', 'Wie viele Felder hat ein Rubik’s Cube insgesamt (sichtbare Farbflächen)?', 54, 1, 1000, 'log', '', 'Sechs Seiten mit je neun Flächen. Möglich sind über 43 Trillionen Stellungen.'),

  // ---------- WIE GROSS? ----------
  Q('gross', 'Wie hoch ist der Mount Everest?', 8849, 100, 100000, 'log', 'm', 'Diese Höhe wurde 2020 gemeinsam von China und Nepal neu vermessen.'),
  Q('gross', 'Wie hoch ist die Zugspitze?', 2962, 10, 100000, 'log', 'm', 'Auf dem Gipfel steht ein goldenes Kreuz, das erste wurde 1851 errichtet.'),
  Q('gross', 'Wie hoch ist der Burj Khalifa in Dubai?', 828, 10, 10000, 'log', 'm', 'Seit 2010 ist er das höchste Gebäude der Welt, mit 163 Etagen.'),
  Q('gross', 'Wie hoch ist der Eiffelturm mit Antennen?', 330, 10, 10000, 'log', 'm', 'Im Sommer wächst er durch die Wärmeausdehnung des Stahls um bis zu 15 cm.'),
  Q('gross', 'Wie hoch ist der Kölner Dom?', 157, 10, 10000, 'log', 'm', 'Er ist die zweithöchste Kirche Deutschlands, nur das Ulmer Münster ist mit 161,5 m höher.'),
  Q('gross', 'Wie hoch ist der Berliner Fernsehturm?', 368, 10, 10000, 'log', 'm', 'Er ist das höchste Bauwerk Deutschlands.'),
  Q('gross', 'Wie hoch ist die Freiheitsstatue einschließlich Sockel?', 93, 1, 10000, 'log', 'm', 'Die Statue war ein Geschenk Frankreichs und wurde 1886 eingeweiht.'),
  Q('gross', 'Wie tief ist der Marianengraben an seiner tiefsten Stelle?', 10994, 100, 1000000, 'log', 'm', 'Der Mount Everest würde darin komplett versinken, mit über 2 km Wasser darüber.'),
  Q('gross', 'Wie groß ist die Fläche Deutschlands?', 357600, 1000, 100000000, 'log', 'km²', 'Russland ist fast 48-mal so groß.'),
  Q('gross', 'Wie groß ist die Fläche des Bodensees?', 536, 1, 100000, 'log', 'km²', 'Die Grenzen auf dem See zwischen Deutschland, Österreich und der Schweiz sind bis heute nicht vertraglich festgelegt.'),
  Q('gross', 'Wie tief ist der Bodensee an seiner tiefsten Stelle?', 251, 1, 10000, 'log', 'm', 'Er versorgt rund vier Millionen Menschen mit Trinkwasser.'),
  Q('gross', 'Wie hoch ist der Brocken im Harz?', 1141, 10, 100000, 'log', 'm', 'An rund 300 Tagen im Jahr liegt er im Nebel.'),
  Q('gross', 'Wie lang ist ein Fußballfeld laut FIFA-Empfehlung?', 105, 1, 10000, 'log', 'm', 'Erlaubt sind für Länderspiele 100 bis 110 m.'),
  Q('gross', 'Wie hoch war die Cheops-Pyramide ursprünglich?', 146.6, 1, 10000, 'log', 'm', 'Heute ist sie nur noch etwa 139 m hoch, die Spitze und die Verkleidung fehlen.', 1),
  Q('gross', 'Wie viel wiegt eine 1-Euro-Münze?', 7.5, 0.1, 1000, 'log', 'g', 'Eine 2-Euro-Münze wiegt 8,5 g.', 1),
  Q('gross', 'Wie lang ist die Golden Gate Bridge insgesamt?', 2737, 10, 100000, 'log', 'm', 'Bei ihrer Eröffnung 1937 war sie die längste Hängebrücke der Welt.'),
  Q('gross', 'Wie groß ist die Fläche Russlands?', 17.1, 0.1, 1000, 'log', 'Mio. km²', 'Russland erstreckt sich über elf Zeitzonen.', 1),
  Q('gross', 'Wie hoch ist der Kilimandscharo?', 5895, 100, 100000, 'log', 'm', 'Er ist der höchste Berg Afrikas und trotz Äquatornähe von Gletschern bedeckt.'),
  Q('gross', 'Welchen Durchmesser hat ein offizieller Fußball ungefähr?', 22, 1, 1000, 'log', 'cm', 'Vorgeschrieben ist ein Umfang von 68 bis 70 cm.'),
  Q('gross', 'Wie hoch ist der Uhrturm „Big Ben“ in London?', 96, 1, 10000, 'log', 'm', 'Eigentlich heißt nur die Glocke Big Ben, der Turm heißt seit 2012 Elizabeth Tower.'),
  Q('gross', 'Wie tief ist der Ozean im weltweiten Durchschnitt?', 3700, 10, 100000, 'log', 'm', 'Rund drei Viertel des Meeresbodens sind noch nicht detailliert kartiert.'),
  Q('gross', 'Wie hoch ist der Großglockner?', 3798, 100, 100000, 'log', 'm', 'Er ist der höchste Berg Österreichs.'),
  Q('gross', 'Wie hoch ist das Empire State Building bis zur Antennenspitze?', 443, 10, 10000, 'log', 'm', 'Es wurde 1931 in nur 410 Tagen gebaut.'),
  Q('gross', 'Wie schwer ist ein Blauwal-Herz ungefähr?', 180, 1, 100000, 'log', 'kg', 'Gewogen wurde es 2014 an einem Wal, der in Kanada gestrandet war.'),
  Q('gross', 'Wie groß ist die Fläche des Saarlands?', 2570, 10, 1000000, 'log', 'km²', 'Das Saarland ist eine beliebte Vergleichsgröße in den Medien, nur Stadtstaaten sind kleiner.'),

  // ---------- WIE TEUER? ----------
  Q('teuer', 'Was kostet in Deutschland eine Briefmarke für einen Standardbrief (seit 2025)?', 0.95, 0.01, 100, 'log', '€', 'Bis Ende 2024 kostete sie noch 85 Cent.', 2),
  Q('teuer', 'Was kostet das Deutschlandticket im Jahr 2026 pro Monat?', 63, 1, 10000, 'log', '€', 'Gestartet ist es im Mai 2023 für 49 €.'),
  Q('teuer', 'Was kostete das erste iPhone 2007 in den USA (4-GB-Modell)?', 499, 10, 100000, 'log', '$', 'In Deutschland kostete es später 399 €, allerdings nur mit Zweijahresvertrag.'),
  Q('teuer', 'Was kostete die erste PlayStation beim Deutschlandstart 1995?', 599, 10, 100000, 'log', 'DM', 'Das sind ungefähr 306 €.'),
  Q('teuer', 'Wie hoch ist der gesetzliche Mindestlohn in Deutschland 2026 pro Stunde?', 13.90, 1, 1000, 'log', '€', 'Bei seiner Einführung im Jahr 2015 lag er bei 8,50 €.', 2),
  Q('teuer', 'Für wie viel wurde das Gemälde „Salvator Mundi“ 2017 versteigert?', 450, 1, 100000, 'log', 'Mio. $', 'Es ist das teuerste jemals verkaufte Gemälde, wo es heute hängt, ist nicht öffentlich bekannt.'),
  Q('teuer', 'Wie hoch war die Ablöse für Neymars Wechsel zu Paris Saint-Germain 2017?', 222, 1, 100000, 'log', 'Mio. €', 'Bis heute ist es der teuerste Transfer der Fußballgeschichte.'),
  Q('teuer', 'Was hat der Bau der Elbphilharmonie gekostet?', 866, 1, 100000, 'log', 'Mio. €', 'Geplant waren ursprünglich 77 Millionen Euro.'),
  Q('teuer', 'Für wie viel kaufte Facebook 2014 WhatsApp?', 19, 0.1, 10000, 'log', 'Mrd. $', 'WhatsApp hatte zu dem Zeitpunkt nur etwa 55 Mitarbeitende.'),
  Q('teuer', 'Für wie viel kaufte Elon Musk 2022 Twitter?', 44, 0.1, 10000, 'log', 'Mrd. $', 'Ein knappes Jahr später benannte er es in „X“ um.'),
  Q('teuer', 'Was kostete das James-Webb-Weltraumteleskop ungefähr?', 10, 0.1, 10000, 'log', 'Mrd. $', 'Geplant war es ursprünglich für unter einer Milliarde Dollar und den Start im Jahr 2007.'),
  Q('teuer', 'Wie hoch ist der Rundfunkbeitrag pro Monat (Stand 2025)?', 18.36, 0.1, 1000, 'log', '€', 'Er wird pro Wohnung erhoben, nicht pro Person oder Gerät.', 2),
  Q('teuer', 'Was kostete die Nintendo Switch 2 zum Start in den USA?', 449.99, 10, 100000, 'log', '$', 'Sie erschien am 5. Juni 2025.', 2),
  Q('teuer', 'Was hat der Bau des Burj Khalifa gekostet?', 1.5, 0.01, 1000, 'log', 'Mrd. $', 'Die Bauzeit betrug rund sechs Jahre, von 2004 bis 2010.', 1),
  Q('teuer', 'Was kostete ein Standardbrief bei der Deutschen Bundespost 1990?', 1, 0.01, 100, 'log', 'DM', 'Ab 1993 kostete er dann 1,10 DM.', 2),
  Q('teuer', 'Was kostete der erste Porsche 911 im Jahr 1964?', 21900, 100, 10000000, 'log', 'DM', 'Gut erhaltene Exemplare aus den 60ern kosten heute oft weit über 100.000 €.'),
  Q('teuer', 'Für wie viel kaufte Microsoft 2023 den Spielekonzern Activision Blizzard?', 69, 0.1, 10000, 'log', 'Mrd. $', 'Es ist die größte Übernahme der Videospielgeschichte.'),
  Q('teuer', 'Was kostete der Alaska-Kauf der USA von Russland 1867?', 7.2, 0.1, 10000, 'log', 'Mio. $', 'Das sind weniger als 5 Dollar pro Quadratkilometer.', 1),

  // ---------- WIE LANGE? ----------
  Q('lange', 'Wie lange wurde am Kölner Dom gebaut, vom Baubeginn bis zur Fertigstellung?', 632, 1, 10000, 'log', 'Jahre', 'Baubeginn war 1248, dann lag der Bau rund 300 Jahre lang still.'),
  Q('lange', 'Wie lange braucht das Licht von der Sonne zur Erde?', 8.3, 0.1, 10000, 'log', 'Minuten', 'Die Sonne, die wir sehen, ist also immer gut acht Minuten alt.', 1),
  Q('lange', 'Wie lange dauerte der Hundertjährige Krieg tatsächlich?', 116, 1, 10000, 'log', 'Jahre', 'Von 1337 bis 1453 kämpften England und Frankreich, mit langen Pausen dazwischen.'),
  Q('lange', 'Wie lange ist ein Elefant trächtig?', 22, 1, 1000, 'log', 'Monate', 'Das ist die längste Tragzeit aller Landsäugetiere.'),
  Q('lange', 'Wie lange ist eine Hündin durchschnittlich trächtig?', 63, 1, 10000, 'log', 'Tage', 'Ein Wurf hat meist zwischen vier und acht Welpen.'),
  Q('lange', 'Wie lange braucht die ISS für eine Erdumrundung?', 92, 1, 100000, 'log', 'Minuten', 'Die Crew erlebt deshalb etwa 16 Sonnenauf- und -untergänge am Tag.'),
  Q('lange', 'Wie lange war Helmut Kohl Bundeskanzler?', 16, 1, 1000, 'log', 'Jahre', 'Von 1982 bis 1998, Angela Merkel war mit 16 Jahren fast genauso lange im Amt.'),
  Q('lange', 'Wie lang ist der Film „Titanic“ von 1997?', 194, 10, 10000, 'log', 'Minuten', 'Er gewann elf Oscars und zog damit mit „Ben Hur“ gleich.'),
  Q('lange', 'Wie lange dauert eine Umdrehung der Venus um sich selbst?', 243, 1, 100000, 'log', 'Erdtage', 'Ein Venustag ist länger als ein Venusjahr mit 225 Tagen.'),
  Q('lange', 'Wie schnell lief Usain Bolt 2009 den 100-m-Weltrekord?', 9.58, 1, 1000, 'log', 'Sekunden', 'Seine Spitzengeschwindigkeit lag bei etwa 44,7 km/h.', 2),
  Q('lange', 'Wie viele Jahre braucht der Halleysche Komet für eine Runde um die Sonne?', 76, 1, 10000, 'log', 'Jahre', 'Er war zuletzt 1986 zu sehen und kommt 2061 wieder.'),
  Q('lange', 'Wie lange dauerte der Flug von Apollo 11 vom Start bis zur Mondlandung?', 102, 1, 10000, 'log', 'Stunden', 'Das sind gut vier Tage, der Rückflug ging etwas schneller.'),
  Q('lange', 'Wie lang ist die Halbwertszeit von Kohlenstoff-14?', 5730, 10, 1000000, 'log', 'Jahre', 'Damit lässt sich organisches Material bis etwa 50.000 Jahre zurück datieren.'),
  Q('lange', 'Wie lange lebt ein rotes Blutkörperchen?', 120, 1, 10000, 'log', 'Tage', 'Der Körper bildet pro Sekunde etwa zwei Millionen neue.'),
  Q('lange', 'Wie lange dauerte Charles Lindberghs Nonstop-Flug über den Atlantik 1927?', 33.5, 1, 10000, 'log', 'Stunden', 'Er flog allein von New York nach Paris und blieb die ganze Zeit wach.', 1),
  Q('lange', 'Wie lange dauerte das längste Tennismatch der Geschichte (Isner gegen Mahut, 2010)?', 665, 10, 100000, 'log', 'Minuten', 'Elf Stunden und fünf Minuten über drei Tage, der fünfte Satz endete 70:68.'),
  Q('lange', 'Wie viele Jahre stand die Berliner Mauer?', 28, 1, 1000, 'log', 'Jahre', 'Seit 2018 ist sie schon länger gefallen, als sie gestanden hat.'),
  Q('lange', 'Wie lange regierte Queen Elizabeth II.?', 70, 1, 1000, 'log', 'Jahre', 'Sie war von 1952 bis 2022 auf dem Thron, so lange wie kein anderer britischer Monarch.'),
  Q('lange', 'Wie lang ist ein Tag auf dem Mars?', 24.6, 1, 1000, 'log', 'Stunden', 'Ein Marstag heißt „Sol“ und ist nur etwa 40 Minuten länger als ein Erdtag.', 1),
  Q('lange', 'Wie lange dauert eine Partie Basketball in der NBA (reine Spielzeit)?', 48, 1, 10000, 'log', 'Minuten', 'Vier Viertel mit je zwölf Minuten, in Europa sind es nur zehn Minuten pro Viertel.'),
  Q('lange', 'Wie lange dauerte der erste Flug der Brüder Wright?', 12, 1, 10000, 'log', 'Sekunden', 'Der längste Flug des Tages dauerte dann 59 Sekunden.'),
];

// Zweite Fragenwelle (Nov. 2026). Wird hinten an die Tages-Reihenfolge angehängt, damit sich bestehende Tage nicht verschieben.
const RAW2 = [
  // ---------- WANN? ----------
  Y('Wann löste sich die Sowjetunion auf?', 1991, 1900, 2026, 'Am 25. Dezember 1991 trat Michail Gorbatschow zurück, am Kreml wurde die rote Flagge eingeholt.'),
  Y('Wann endete der Erste Weltkrieg mit dem Waffenstillstand von Compiègne?', 1918, 1850, 2000, 'Die Waffen schwiegen am 11. November 1918 um 11 Uhr.'),
  Y('Wann trat das deutsche Grundgesetz in Kraft?', 1949, 1900, 2026, 'Es wurde am 23. Mai 1949 verkündet und war eigentlich nur als Übergangslösung gedacht.'),
  Y('Wann fuhr die erste Eisenbahn in Deutschland, zwischen Nürnberg und Fürth?', 1835, 1700, 2000, 'Die Lokomotive „Adler“ brauchte für die gut 6 km etwa neun Minuten.'),
  Y('Wann stieg der erste Zeppelin über dem Bodensee auf?', 1900, 1800, 2000, 'Der LZ 1 blieb am 2. Juli 1900 rund 18 Minuten in der Luft.'),
  Y('Wann landete die erste Raumsonde erfolgreich auf dem Mars?', 1976, 1940, 2026, 'Viking 1 setzte am 20. Juli 1976 auf, genau sieben Jahre nach der Mondlandung.'),
  Y('Wann wurde Deutschland zum ersten Mal Fußball-Weltmeister?', 1954, 1900, 2026, 'Das „Wunder von Bern“: 3:2 gegen die als unschlagbar geltenden Ungarn.'),
  Y('Wann schickte die Sowjetunion mit Sputnik den ersten Satelliten ins All?', 1957, 1900, 2026, 'Sein Piepen konnte man mit einfachen Funkempfängern auf der ganzen Welt hören.'),
  Y('Wann wurde Apple gegründet?', 1976, 1950, 2026, 'Steve Jobs, Steve Wozniak und Ronald Wayne gründeten die Firma am 1. April 1976.'),
  Y('Wann erschien das erste Wörterbuch von Konrad Duden?', 1880, 1700, 2000, 'Es hatte rund 27.000 Stichwörter, heute sind es weit über 100.000.'),
  Y('Wann entdeckte Howard Carter das Grab des Tutanchamun?', 1922, 1800, 2000, 'Es war eines der wenigen Pharaonengräber, die nicht schon in der Antike geplündert worden waren.'),
  Y('Wann wurden die ersten Nobelpreise verliehen?', 1901, 1800, 2000, 'Der erste Physik-Nobelpreis ging an Wilhelm Conrad Röntgen.'),
  Y('Wann wurde Rom der Legende nach gegründet?', -753, -2000, 1000, 'Romulus soll die Stadt am 21. April 753 v. Chr. gegründet haben, der Tag wird in Rom bis heute gefeiert.'),
  Y('Wann wurde der letzte weströmische Kaiser abgesetzt?', 476, -500, 1500, 'Romulus Augustulus war damals noch ein Jugendlicher und wurde in den Ruhestand geschickt.'),
  Y('Wann stellte Karl Drais in Mannheim seine Laufmaschine vor, den Vorläufer des Fahrrads?', 1817, 1600, 2000, 'Sie hatte noch keine Pedale, man stieß sich mit den Füßen vom Boden ab.'),
  Y('Wann wurde die erste SMS verschickt?', 1992, 1960, 2026, 'Sie lautete „Merry Christmas“ und wurde von einem Computer an ein Handy geschickt.'),
  Y('Wann wurde der erste Spieltag der Fußball-Bundesliga ausgetragen?', 1963, 1900, 2026, 'Das erste Tor schoss Timo Konietzka für Borussia Dortmund, nach weniger als einer Minute.'),
  Y('Wann lief der erste „Tatort“ im Fernsehen?', 1970, 1940, 2026, 'Die erste Folge hieß „Taxi nach Leipzig“.'),
  Y('Wann stiegen zum ersten Mal Menschen mit einem Heißluftballon auf?', 1783, 1600, 2000, 'Der Ballon der Brüder Montgolfier flog in Paris, vorher hatten schon ein Schaf, eine Ente und ein Hahn den Test überlebt.'),
  Y('Wann wurden die Römischen Verträge unterzeichnet, der Grundstein der heutigen EU?', 1957, 1900, 2026, 'Sechs Länder gründeten damit die Europäische Wirtschaftsgemeinschaft.'),
  Y('Wann wurde das Spiel Monopoly zum ersten Mal von Parker Brothers verkauft?', 1935, 1850, 2026, 'Die Idee stammt von Lizzie Magie, die damit schon 1904 die Folgen von Monopolen zeigen wollte.'),

  // ---------- WIE WEIT? ----------
  Q('weit', 'Wie weit ist es per Luftlinie von München nach Hamburg?', 612, 10, 5000, 'log', 'km', 'Hamburg und München sind die beiden größten Städte Deutschlands nach Berlin.'),
  Q('weit', 'Wie weit ist es per Luftlinie von Berlin nach Paris?', 878, 10, 10000, 'log', 'km', 'Mit dem ICE über Frankfurt dauert die Fahrt etwa acht Stunden.'),
  Q('weit', 'Wie weit ist es per Luftlinie von Köln nach Berlin?', 477, 10, 5000, 'log', 'km', 'Köln liegt damit fast genau so weit von Berlin entfernt wie München.'),
  Q('weit', 'Wie weit ist es per Luftlinie von Rom nach Athen?', 1052, 50, 20000, 'log', 'km', 'Beide Städte gelten als Wiegen der europäischen Zivilisation.'),
  Q('weit', 'Wie weit ist es per Luftlinie von New York nach Los Angeles?', 3936, 100, 50000, 'log', 'km', 'Das ist ungefähr so weit wie von Lissabon nach Moskau.'),
  Q('weit', 'Wie weit ist es per Luftlinie von Frankfurt nach Dubai?', 4845, 100, 50000, 'log', 'km', 'Ein Direktflug dauert etwa sechs Stunden.'),
  Q('weit', 'Wie lang ist die Themse?', 346, 10, 10000, 'log', 'km', 'Sie ist der längste Fluss, der komplett in England verläuft.'),
  Q('weit', 'Wie lang ist die Mosel?', 544, 10, 10000, 'log', 'km', 'Sie entspringt in den französischen Vogesen und mündet am Deutschen Eck in Koblenz in den Rhein.'),
  Q('weit', 'Wie lang ist die Wolga?', 3530, 50, 50000, 'log', 'km', 'Sie ist der längste Fluss Europas und mündet ins Kaspische Meer.'),
  Q('weit', 'Wie lang ist der Panamakanal?', 82, 1, 5000, 'log', 'km', 'Schiffe werden in Schleusen um rund 26 Meter angehoben, um einen See in der Mitte zu überqueren.'),
  Q('weit', 'Wie lang ist der Suezkanal?', 193, 1, 10000, 'log', 'km', 'Er kommt ganz ohne Schleusen aus, weil Mittelmeer und Rotes Meer fast gleich hoch liegen.'),
  Q('weit', 'Wie lang ist der Gotthard-Basistunnel?', 57, 1, 1000, 'log', 'km', 'Er wurde 2016 eröffnet und ist der längste Eisenbahntunnel der Welt.'),
  Q('weit', 'Welchen Durchmesser hat der Mond?', 3474, 10, 1000000, 'log', 'km', 'Das ist etwa ein Viertel des Erddurchmessers.'),
  Q('weit', 'Welchen Durchmesser hat die Sonne?', 1.39, 0.001, 1000, 'log', 'Mio. km', 'Etwa 109 Erden passen nebeneinander über den Sonnendurchmesser.', 2),
  Q('weit', 'Wie weit ist ein Lichtjahr?', 9.46, 0.01, 10000, 'log', 'Billionen km', 'Der nächste Stern nach der Sonne, Proxima Centauri, ist rund 4,2 Lichtjahre entfernt.', 2),
  Q('weit', 'Wie lang ist das Great Barrier Reef?', 2300, 10, 100000, 'log', 'km', 'Es ist die größte von Lebewesen gebaute Struktur der Erde und aus dem All zu sehen.'),
  Q('weit', 'Aus welcher Höhe sprang Felix Baumgartner 2012 aus der Stratosphäre?', 39, 1, 1000, 'log', 'km', 'Er durchbrach im freien Fall als erster Mensch ohne Fahrzeug die Schallmauer.'),

  // ---------- WIE VIELE? ----------
  Q('viele', 'Wie viele Menschen leben in Hamburg?', 1.9, 0.01, 100, 'log', 'Mio.', 'Hamburg hat mehr Brücken als Venedig und Amsterdam zusammen.', 1),
  Q('viele', 'Wie viele Menschen leben in München?', 1.5, 0.01, 100, 'log', 'Mio.', 'München ist die am dichtesten besiedelte Großstadt Deutschlands.', 1),
  Q('viele', 'Wie viele Menschen leben in Österreich?', 9.2, 0.1, 1000, 'log', 'Mio.', 'Etwa jede fünfte Person davon lebt in Wien.', 1),
  Q('viele', 'Wie viele Menschen leben in der Schweiz?', 9, 0.1, 1000, 'log', 'Mio.', 'Die Schweiz hat vier Landessprachen: Deutsch, Französisch, Italienisch und Rätoromanisch.'),
  Q('viele', 'Wie viele Menschen leben in den USA?', 340, 1, 10000, 'log', 'Mio.', 'Damit sind die USA das bevölkerungsreichste Land nach Indien und China.'),
  Q('viele', 'Wie viele Menschen leben in China?', 1.41, 0.01, 100, 'log', 'Mrd.', 'Seit 2022 schrumpft Chinas Bevölkerung.', 2),
  Q('viele', 'Wie viele Herzen hat ein Oktopus?', 3, 1, 100, 'log', '', 'Zwei pumpen Blut durch die Kiemen, eines durch den restlichen Körper. Sein Blut ist blau.'),
  Q('viele', 'Wie viele Haare hat ein Mensch ungefähr auf dem Kopf?', 100000, 100, 100000000, 'log', '', 'Jeden Tag fallen davon normalerweise 50 bis 100 aus.'),
  Q('viele', 'Wie viele Länder gehören zur Europäischen Union?', 27, 1, 1000, 'log', '', 'Seit dem Austritt Großbritanniens im Jahr 2020 sind es 27.'),
  Q('viele', 'Wie viele Spieler hat eine Rugby-Union-Mannschaft auf dem Feld?', 15, 1, 1000, 'log', '', 'Beim Siebener-Rugby, das olympisch ist, sind es nur sieben.'),
  Q('viele', 'Wie viele Karten hat ein Skatblatt?', 32, 1, 1000, 'log', '', 'Das Skatspiel wurde Anfang des 19. Jahrhunderts in Altenburg in Thüringen erfunden.'),
  Q('viele', 'Wie viele Felder hat ein Monopoly-Spielbrett?', 40, 1, 1000, 'log', '', 'Darunter 22 Straßen, 4 Bahnhöfe und 2 Werke.'),
  Q('viele', 'Wie viele Mitgliedsstaaten hat die NATO (Stand 2026)?', 32, 1, 1000, 'log', '', 'Zuletzt kamen Finnland 2023 und Schweden 2024 dazu.'),
  Q('viele', 'Wie viele Muskeln hat der menschliche Körper ungefähr?', 650, 10, 100000, 'log', '', 'Der größte ist der große Gesäßmuskel, der kleinste sitzt im Ohr.'),
  Q('viele', 'Aus wie vielen Inseln bestehen die Malediven ungefähr?', 1200, 10, 1000000, 'log', '', 'Nur rund 200 davon sind bewohnt, und kaum eine liegt höher als zwei Meter über dem Meer.'),
  Q('viele', 'Wie viele Seen gibt es in Finnland?', 188000, 100, 100000000, 'log', '', 'Gezählt werden alle Seen, die größer als 5 Ar sind. Finnland heißt nicht umsonst „Land der tausend Seen“.'),
  Q('viele', 'An wie viele Länder grenzt Deutschland?', 9, 1, 100, 'log', '', 'Kein anderes Land der EU hat so viele Nachbarländer.'),
  Q('viele', 'Wie viele Tasten hat eine normale deutsche PC-Tastatur mit Ziffernblock?', 105, 1, 10000, 'log', '', 'Amerikanische Tastaturen haben eine Taste weniger, weil die Taste mit < > | fehlt.'),
  Q('viele', 'Wie viele Monde hat der Mars?', 2, 1, 100, 'log', '', 'Sie heißen Phobos und Deimos, griechisch für Furcht und Schrecken.'),

  // ---------- WIE GROSS? ----------
  Q('gross', 'Wie hoch ist das Matterhorn?', 4478, 100, 100000, 'log', 'm', 'Es wurde 1865 zum ersten Mal bestiegen, beim Abstieg starben vier der sieben Bergsteiger.'),
  Q('gross', 'Wie hoch ist der Feldberg im Schwarzwald?', 1493, 10, 100000, 'log', 'm', 'Er ist der höchste Berg Deutschlands außerhalb der Alpen.'),
  Q('gross', 'Wie hoch ist der Turm des Ulmer Münsters?', 161.5, 1, 10000, 'log', 'm', 'Er ist der höchste Kirchturm der Welt, oben warten 768 Stufen.', 1),
  Q('gross', 'Wie hoch ist der Tokyo Skytree?', 634, 10, 10000, 'log', 'm', 'Er ist der höchste Fernsehturm der Welt.'),
  Q('gross', 'Wie hoch sind die Petronas Towers in Kuala Lumpur?', 452, 10, 10000, 'log', 'm', 'Sie waren von 1998 bis 2004 die höchsten Gebäude der Welt.'),
  Q('gross', 'Wie hoch ist die Christusstatue in Rio de Janeiro ohne Sockel?', 30, 1, 1000, 'log', 'm', 'Ihre Arme sind von Fingerspitze zu Fingerspitze 28 Meter breit.'),
  Q('gross', 'Wie groß ist die Fläche Berlins?', 891, 10, 100000, 'log', 'km²', 'Berlin ist flächenmäßig mehr als achtmal so groß wie Paris innerhalb der Stadtgrenzen.'),
  Q('gross', 'Wie groß ist die Fläche Bayerns?', 70550, 100, 10000000, 'log', 'km²', 'Bayern ist das größte Bundesland und ungefähr so groß wie Irland.'),
  Q('gross', 'Wie groß ist die Fläche Australiens?', 7.69, 0.01, 1000, 'log', 'Mio. km²', 'Australien ist etwa 21-mal so groß wie Deutschland.', 2),
  Q('gross', 'Wie lang war die Titanic?', 269, 1, 10000, 'log', 'm', 'Das sind ungefähr zweieinhalb Fußballfelder.'),
  Q('gross', 'Wie lang ist ein Airbus A380?', 72.7, 1, 1000, 'log', 'm', 'Er ist das größte Passagierflugzeug der Welt, die Produktion endete 2021.', 1),
  Q('gross', 'Wie schwer ist die Metallkonstruktion des Eiffelturms?', 7300, 10, 10000000, 'log', 't', 'Würde man den Stahl einschmelzen, ergäbe er auf der Grundfläche des Turms eine Platte von nur etwa 6 cm Dicke.'),
  Q('gross', 'Wie tief ist der Baikalsee an seiner tiefsten Stelle?', 1642, 10, 100000, 'log', 'm', 'Er ist der tiefste See der Welt und enthält etwa ein Fünftel des flüssigen Süßwassers der Erde.'),
  Q('gross', 'Wie groß ist die Fläche des Kaspischen Meeres?', 371000, 1000, 100000000, 'log', 'km²', 'Es ist das größte Binnengewässer der Erde, sein Wasser ist leicht salzig.'),
  Q('gross', 'Wie lang ist eine Tischtennisplatte?', 274, 10, 10000, 'log', 'cm', 'Sie ist 152,5 cm breit und 76 cm hoch.'),
  Q('gross', 'In welcher Höhe hängt ein Basketballkorb?', 305, 10, 10000, 'log', 'cm', 'Das sind genau 10 Fuß, die Höhe stammt noch vom Erfinder James Naismith aus dem Jahr 1891.'),

  // ---------- WIE TEUER? ----------
  Q('teuer', 'Für wie viel kaufte Facebook 2012 Instagram?', 1, 0.01, 1000, 'log', 'Mrd. $', 'Instagram hatte damals nur 13 Mitarbeitende.', 1),
  Q('teuer', 'Für wie viel kaufte Google 2006 YouTube?', 1.65, 0.01, 1000, 'log', 'Mrd. $', 'Damals hielten viele den Preis für völlig übertrieben.', 2),
  Q('teuer', 'Für wie viel kaufte Microsoft 2014 die Minecraft-Firma Mojang?', 2.5, 0.01, 1000, 'log', 'Mrd. $', 'Minecraft-Erfinder Markus „Notch“ Persson verließ danach die Firma.', 1),
  Q('teuer', 'Für wie viel kauften die USA 1803 Louisiana von Frankreich?', 15, 0.1, 10000, 'log', 'Mio. $', 'Das Gebiet war viel größer als der heutige Bundesstaat und verdoppelte die Fläche der USA.'),
  Q('teuer', 'Für wie viel wurde 2022 ein Mercedes 300 SLR Uhlenhaut Coupé versteigert?', 135, 1, 100000, 'log', 'Mio. €', 'Es ist das teuerste jemals verkaufte Auto.'),
  Q('teuer', 'Was hat der Bau des Gotthard-Basistunnels gekostet?', 12.2, 0.1, 10000, 'log', 'Mrd. CHF', 'Die Bauarbeiten dauerten 17 Jahre.', 1),
  Q('teuer', 'Was kostete ein Ford Model T bei seiner Einführung 1908?', 850, 10, 1000000, 'log', '$', 'Durch das Fließband sank der Preis bis Mitte der 1920er auf unter 300 Dollar.'),
  Q('teuer', 'Was kostete der erste Apple-Computer, der Apple I, im Jahr 1976?', 666.66, 10, 1000000, 'log', '$', 'Heute werden erhaltene Exemplare für Hunderttausende Dollar versteigert.', 2),
  Q('teuer', 'Für wie viel wurde 2021 die Briefmarke „British Guiana 1c magenta“ versteigert?', 8.3, 0.01, 10000, 'log', 'Mio. $', 'Es gibt nur ein einziges Exemplar dieser Briefmarke von 1856.', 1),
  Q('teuer', 'Was kostete 2025 ein 30-Sekunden-Werbespot beim Super Bowl ungefähr?', 8, 0.01, 10000, 'log', 'Mio. $', 'Das sind über 260.000 Dollar pro Sekunde.'),
  Q('teuer', 'Was hat das gesamte Apollo-Mondprogramm damals gekostet?', 25.8, 0.1, 10000, 'log', 'Mrd. $', 'Heute entspräche das weit über 200 Milliarden Dollar.', 1),
  Q('teuer', 'Wie viel war Shohei Ohtanis Baseball-Vertrag von 2023 über zehn Jahre wert?', 700, 1, 100000, 'log', 'Mio. $', 'Den Großteil davon bekommt er erst nach Ende der Vertragslaufzeit ausgezahlt.'),
  Q('teuer', 'Wie hoch war die Ablöse für Jude Bellinghams Wechsel zu Real Madrid 2023 (ohne Bonuszahlungen)?', 103, 1, 100000, 'log', 'Mio. €', 'Mit Bonuszahlungen kann die Summe auf über 130 Millionen Euro steigen.'),

  // ---------- WIE LANGE? ----------
  Q('lange', 'Wie lang ist ein Tag auf dem Jupiter?', 9.9, 0.1, 10000, 'log', 'Stunden', 'Jupiter dreht sich schneller als jeder andere Planet im Sonnensystem.', 1),
  Q('lange', 'Wie lange braucht Neptun für eine Runde um die Sonne?', 165, 1, 100000, 'log', 'Jahre', 'Seit seiner Entdeckung 1846 hat er die Sonne erst einmal umrundet.'),
  Q('lange', 'Wie lange ist ein Pferd trächtig?', 11, 1, 1000, 'log', 'Monate', 'Fohlen können schon wenige Stunden nach der Geburt laufen.'),
  Q('lange', 'Wie schnell lief Wayde van Niekerk 2016 den 400-m-Weltrekord?', 43.03, 1, 10000, 'log', 'Sekunden', 'Er lief dabei auf der ungünstigen Außenbahn 8.', 2),
  Q('lange', 'Wie lange dauert die Fahrt mit der Transsibirischen Eisenbahn von Moskau nach Wladiwostok ungefähr?', 7, 0.1, 1000, 'log', 'Tage', 'Die Strecke ist über 9.000 km lang und führt durch sieben Zeitzonen.'),
  Q('lange', 'Wie lang ist die Halbwertszeit von Uran-238?', 4.47, 0.001, 1000, 'log', 'Mrd. Jahre', 'Das ist ungefähr so alt wie die Erde selbst.', 2),
  Q('lange', 'Wie alt ist das Universum?', 13.8, 0.01, 10000, 'log', 'Mrd. Jahre', 'Das älteste Licht, das wir messen können, ist die kosmische Hintergrundstrahlung aus der Zeit kurz nach dem Urknall.', 1),
  Q('lange', 'Wie alt ist die Erde?', 4.54, 0.001, 1000, 'log', 'Mrd. Jahre', 'Das Alter wurde mit Hilfe von Meteoriten und radioaktivem Zerfall bestimmt.', 2),
  Q('lange', 'Wie lang ist die Kinofassung von „Der Herr der Ringe: Die Rückkehr des Königs“?', 201, 10, 10000, 'log', 'Minuten', 'Die erweiterte Fassung dauert über vier Stunden.'),
  Q('lange', 'Wie lange brauchte die Concorde ungefähr von London nach New York?', 3.5, 0.1, 100, 'log', 'Stunden', 'Wegen der Zeitverschiebung landete man früher, als man gestartet war.', 1),
  Q('lange', 'Wie lange braucht der Mond für eine Umrundung der Erde?', 27.3, 1, 10000, 'log', 'Tage', 'Von Vollmond zu Vollmond sind es aber 29,5 Tage, weil die Erde sich in der Zeit um die Sonne weiterbewegt.', 1),
  Q('lange', 'Wie lange dauert ein Handballspiel (reine Spielzeit)?', 60, 1, 10000, 'log', 'Minuten', 'Gespielt werden zwei Halbzeiten zu je 30 Minuten.'),
  Q('lange', 'Wie lange dauerte der Bau des Empire State Building?', 410, 10, 100000, 'log', 'Tage', 'In Spitzenzeiten wuchs es um mehr als vier Stockwerke pro Woche.'),
  Q('lange', 'Wie viele Jahre war Franklin D. Roosevelt Präsident der USA?', 12, 1, 1000, 'log', 'Jahre', 'Er ist der einzige US-Präsident mit mehr als zwei Amtszeiten, danach wurde das per Verfassung verboten.'),
];


// Dritte Welle: Fragen für die Themen-Tage (Sport-Sonntag, Popkultur-Freitag).
const S = (cat, q, a, min, max, scale, unit, fact, dec = 0) => ({ ...Q(cat, q, a, min, max, scale, unit, fact, dec), theme: 'sport' });
const SY = (q, a, min, max, fact) => ({ ...Y(q, a, min, max, fact), theme: 'sport' });
const P = (cat, q, a, min, max, scale, unit, fact, dec = 0) => ({ ...Q(cat, q, a, min, max, scale, unit, fact, dec), theme: 'pop' });
const PY = (q, a, min, max, fact) => ({ ...Y(q, a, min, max, fact), theme: 'pop' });
const RAW3 = [
  // ---------- SPORT ----------
  SY('Wann wurde Deutschland zum vierten Mal Fußball-Weltmeister?', 2014, 1950, 2026, 'Mario Götze schoss das Siegtor im Finale gegen Argentinien in der Verlängerung.'),
  SY('Wann fand das „Sommermärchen“, die Fußball-WM in Deutschland, statt?', 2006, 1950, 2026, 'Deutschland wurde Dritter, Weltmeister wurde Italien.'),
  SY('Wann gewann Boris Becker als bis heute jüngster Spieler Wimbledon?', 1985, 1950, 2026, 'Er war damals 17 Jahre alt und ungesetzt.'),
  SY('Wann holte Michael Schumacher seinen ersten Formel-1-WM-Titel?', 1994, 1950, 2026, 'Er gewann ihn mit Benetton, erst danach wechselte er zu Ferrari.'),
  SY('Wann fanden die Olympischen Sommerspiele in München statt?', 1972, 1900, 2026, 'Das Olympiastadion mit seinem Zeltdach gilt bis heute als Meisterwerk der Architektur.'),
  SY('Wann gewann Steffi Graf den „Golden Slam“ aus allen vier Grand-Slam-Turnieren und Olympia-Gold?', 1988, 1950, 2026, 'Das hat im Einzel bis heute niemand sonst in einem Kalenderjahr geschafft.'),
  SY('Wann wurde der FC Bayern München gegründet?', 1900, 1850, 2000, 'Elf Fußballer verließen dafür ihren alten Turnverein, der keinen Fußball wollte.'),
  SY('Wann wurde der Europapokal der Landesmeister in „Champions League“ umbenannt?', 1992, 1950, 2026, 'Erster Sieger unter dem neuen Namen war Olympique Marseille.'),
  SY('Wann wurde Deutschland zum ersten Mal Weltmeister im Frauenfußball?', 2003, 1970, 2026, 'Nia Künzer köpfte im Finale gegen Schweden das Golden Goal.'),
  SY('Wann fand der erste Ironman-Triathlon auf Hawaii statt?', 1978, 1950, 2026, 'Damals gingen nur 15 Leute an den Start, 12 kamen ins Ziel.'),
  S('viele', 'Wie oft wurde Brasilien Fußball-Weltmeister?', 5, 1, 100, 'log', 'Mal', 'Brasilien ist auch das einzige Land, das bei jeder WM dabei war.'),
  S('viele', 'Wie viele Tore schoss Miroslav Klose insgesamt bei Weltmeisterschaften?', 16, 1, 1000, 'log', 'Tore', 'Das ist bis heute WM-Rekord.'),
  S('viele', 'Wie viele Formel-1-WM-Titel gewann Michael Schumacher?', 7, 1, 100, 'log', 'Titel', 'Lewis Hamilton hat diesen Rekord später eingestellt.'),
  S('viele', 'Wie viele Grand-Slam-Titel gewann Steffi Graf im Einzel?', 22, 1, 1000, 'log', 'Titel', 'Davon allein sieben in Wimbledon.'),
  S('viele', 'Wie viele Bundesliga-Tore schoss Robert Lewandowski in der Saison 2020/21?', 41, 1, 1000, 'log', 'Tore', 'Damit brach er den 49 Jahre alten Rekord von Gerd Müller (40 Tore).'),
  S('viele', 'Wie viele Löcher hat ein normaler Golfplatz?', 18, 1, 1000, 'log', '', 'Die Zahl 18 setzte sich durch, weil der Old Course in St Andrews so viele hatte.'),
  S('viele', 'Wie viele Zuschauer passen ins Londoner Wembley-Stadion?', 90000, 1000, 10000000, 'log', '', 'Es ist das größte Stadion Großbritanniens.'),
  S('viele', 'Wie viele Mannschaften spielen bei der Fußball-WM 2026?', 48, 1, 1000, 'log', 'Teams', 'Zuvor waren es seit 1998 immer 32 Mannschaften.'),
  S('viele', 'Wie viele Olympia-Medaillen gewann Schwimmer Michael Phelps insgesamt?', 28, 1, 1000, 'log', 'Medaillen', 'Davon sind 23 aus Gold.'),
  S('viele', 'Wie viele Spieltage hat eine Saison der Fußball-Bundesliga?', 34, 1, 1000, 'log', '', '18 Mannschaften spielen jeweils zweimal gegeneinander.'),
  S('viele', 'Wie alt war Pelé bei seinem ersten WM-Titel 1958?', 17, 1, 100, 'log', 'Jahre', 'Er schoss im Finale gegen Schweden zwei Tore.'),
  S('gross', 'Wie lang ist ein olympisches Schwimmbecken?', 50, 1, 1000, 'log', 'm', 'Es hat 10 Bahnen, geschwommen wird aber meist nur auf den mittleren acht.'),
  S('gross', 'Wie hoch ist ein Fußballtor?', 244, 10, 10000, 'log', 'cm', 'Das sind genau 8 Fuß, die Breite beträgt 8 Yards, also 7,32 m.'),
  S('gross', 'Wie schwer ist die Kugel beim Kugelstoßen der Männer?', 7.26, 0.1, 1000, 'log', 'kg', 'Das entspricht genau 16 englischen Pfund.', 2),
  S('weit', 'Wie lang ist eine Runde auf der Nordschleife des Nürburgrings?', 20.8, 0.1, 1000, 'log', 'km', 'Jackie Stewart nannte die Strecke „die grüne Hölle“.', 1),
  S('gross', 'Wie weit sprang Mike Powell 1991 beim Weitsprung-Weltrekord?', 8.95, 0.1, 100, 'log', 'm', 'Der Rekord hält schon seit über 30 Jahren.', 2),
  S('gross', 'Wie hoch sprang Javier Sotomayor 1993 beim Hochsprung-Weltrekord?', 2.45, 0.1, 100, 'log', 'm', 'Er war damit deutlich höher, als er selbst groß war (1,93 m).', 2),
  S('lange', 'Wie lange dauert eine Runde bei einem Profi-Boxkampf?', 3, 0.1, 1000, 'log', 'Minuten', 'Dazwischen gibt es jeweils eine Minute Pause.'),
  S('teuer', 'Wie viel bezahlte Paris Saint-Germain 2018 für Kylian Mbappé an Monaco?', 180, 1, 100000, 'log', 'Mio. €', 'Er war damals erst 19 Jahre alt und gerade Weltmeister geworden.'),
  S('teuer', 'Wie hoch war 2025 das Preisgeld für den Wimbledon-Sieg im Einzel?', 3, 0.01, 1000, 'log', 'Mio. £', 'Der erste Wimbledon-Sieger 1877 bekam einen Silberpokal im Wert von 25 Guineen.'),
  S('gross', 'Wie viel wiegt ein Tischtennisball?', 2.7, 0.01, 1000, 'log', 'g', 'Sein Durchmesser beträgt 40 mm.', 1),
  S('lange', 'Wie lange dauert ein Eishockeyspiel (reine Spielzeit)?', 60, 1, 10000, 'log', 'Minuten', 'Gespielt werden drei Drittel zu je 20 Minuten.'),
  S('gross', 'Wie hoch hängt das Netz beim Volleyball der Männer?', 243, 10, 10000, 'log', 'cm', 'Bei den Frauen sind es 224 cm.'),
  S('weit', 'Wie lang ist die Schwimmstrecke beim Ironman?', 3.86, 0.01, 1000, 'log', 'km', 'Danach folgen 180 km Radfahren und ein Marathon.', 2),
  S('viele', 'Wie viele Spielerinnen und Spieler stehen beim Volleyball pro Team auf dem Feld?', 6, 1, 100, 'log', '', 'Nach jedem Aufschlagwechsel rotieren alle eine Position weiter.'),

  // ---------- POPKULTUR ----------
  PY('Wann erschien „Super Mario Bros.“ für das NES?', 1985, 1960, 2026, 'Das Spiel verkaufte sich über 40 Millionen Mal.'),
  PY('Wann erschienen in Japan die ersten Pokémon-Spiele „Rot“ und „Grün“?', 1996, 1970, 2026, 'In Europa kamen sie erst 1999 als „Rot“ und „Blau“ heraus.'),
  PY('Wann erschien Michael Jacksons Album „Thriller“?', 1982, 1950, 2026, 'Es gilt als das meistverkaufte Album aller Zeiten.'),
  PY('Wann lief die erste Folge der Serie „Die Simpsons“?', 1989, 1950, 2026, 'Vorher gab es die Figuren schon als kurze Clips in der „Tracey Ullman Show“.'),
  PY('Wann gewann ABBA mit „Waterloo“ den Eurovision Song Contest?', 1974, 1950, 2026, 'Ausgerechnet im englischen Brighton sangen sie über Napoleons Niederlage.'),
  PY('Wann gewann Lena mit „Satellite“ den Eurovision Song Contest?', 2010, 1950, 2026, 'Es war der zweite deutsche ESC-Sieg nach 28 Jahren.'),
  PY('Wann gewann Nicole mit „Ein bisschen Frieden“ den Eurovision Song Contest?', 1982, 1950, 2026, 'Es war der erste ESC-Sieg für Deutschland.'),
  PY('Wann wurde Netflix gegründet?', 1997, 1970, 2026, 'Anfangs verschickte Netflix DVDs per Post.'),
  PY('Wann ging Spotify an den Start?', 2008, 1980, 2026, 'Spotify wurde in Schweden gegründet.'),
  PY('Wann kam der erste „Harry Potter“-Film ins Kino?', 2001, 1980, 2026, 'Daniel Radcliffe war bei den Dreharbeiten elf Jahre alt.'),
  PY('Wann kam „Der König der Löwen“ als Zeichentrickfilm ins Kino?', 1994, 1960, 2026, 'Die Musik schrieben Elton John und Hans Zimmer.'),
  PY('Wann veröffentlichte Queen „Bohemian Rhapsody“?', 1975, 1950, 2026, 'Die Plattenfirma hielt den fast sechsminütigen Song für zu lang fürs Radio.'),
  PY('Wann erschien die erste Asterix-Geschichte?', 1959, 1900, 2026, 'Sie erschien in der französischen Comic-Zeitschrift „Pilote“.'),
  PY('Wann lief die erste Sendung von „Wetten, dass..?“?', 1981, 1950, 2026, 'Erfinder und erster Moderator war Frank Elstner.'),
  PY('Wann kam der erste „Fluch der Karibik“-Film ins Kino?', 2003, 1980, 2026, 'Der Film basiert auf einer Fahrgeschäft-Attraktion in Disneyland.'),
  PY('Wann wurde der LEGO-Stein mit Röhren auf der Unterseite patentiert?', 1958, 1900, 2026, 'Steine von damals passen bis heute auf neue Steine.'),
  PY('Wann erfand Alexei Paschitnow das Spiel Tetris?', 1984, 1950, 2026, 'Er programmierte es in Moskau auf einem sowjetischen Computer.'),
  PY('Wann erschien der Battle-Royale-Modus von „Fortnite“?', 2017, 1990, 2026, 'Er war kostenlos und wurde innerhalb weniger Monate ein Welterfolg.'),
  PY('Wann kam die PlayStation 2 in Japan auf den Markt?', 2000, 1980, 2026, 'Sie ist die meistverkaufte Spielkonsole aller Zeiten.'),
  P('viele', 'Wie viele Oscars gewann „Der Herr der Ringe: Die Rückkehr des Königs“?', 11, 1, 100, 'log', 'Oscars', 'Er gewann in jeder Kategorie, in der er nominiert war.'),
  P('viele', 'Wie viele Folgen hat die Serie „Friends“?', 236, 1, 10000, 'log', 'Folgen', 'Verteilt auf zehn Staffeln von 1994 bis 2004.'),
  P('viele', 'Wie viele Staffeln hat „Game of Thrones“?', 8, 1, 100, 'log', 'Staffeln', 'Die letzte Staffel hatte nur sechs Folgen.'),
  P('viele', 'Wie viele Pokémon gab es in der ersten Generation?', 151, 1, 10000, 'log', '', 'Nummer 151 ist Mew, das heimlich ins fertige Spiel programmiert wurde.'),
  P('viele', 'Wie viele Songs sind auf Michael Jacksons Album „Thriller“?', 9, 1, 100, 'log', 'Songs', 'Sieben davon wurden als Single veröffentlicht.'),
  P('viele', 'Wie viele Nummer-1-Hits hatten die Beatles in den US-Charts?', 20, 1, 1000, 'log', '', 'Das ist bis heute Rekord für eine Band.'),
  P('viele', 'Wie viele Noppen hat ein klassischer 2×4-LEGO-Stein?', 8, 1, 100, 'log', '', 'Sechs solche Steine lassen sich auf über 915 Millionen Arten kombinieren.'),
  P('viele', 'Wie viele PlayStation-2-Konsolen wurden insgesamt verkauft?', 160, 1, 10000, 'log', 'Mio.', 'Produziert wurde sie bis 2013, also fast 13 Jahre lang.'),
  P('viele', 'Wie alt war Mozart, als er sein erstes Stück komponierte?', 5, 1, 100, 'log', 'Jahre', 'Es ist ein kurzes Andante für Klavier.'),
  P('teuer', 'Wie hoch war das Budget des Films „Avatar“ von 2009?', 237, 1, 100000, 'log', 'Mio. $', 'Regisseur James Cameron hatte die Idee schon in den 1990ern, die Technik war aber noch nicht so weit.'),
  P('teuer', 'Wie viel spielte „Avatar“ weltweit an den Kinokassen ein?', 2.92, 0.01, 1000, 'log', 'Mrd. $', 'Er ist der erfolgreichste Film aller Zeiten.', 2),
  P('teuer', 'Wie hoch war das Budget von „Titanic“ (1997)?', 200, 1, 100000, 'log', 'Mio. $', 'Damit war er damals der teuerste Film, der je gedreht wurde.'),
  P('lange', 'Wie lang ist „Bohemian Rhapsody“ von Queen?', 355, 10, 10000, 'log', 'Sekunden', 'Also 5 Minuten und 55 Sekunden.'),
  P('lange', 'Wie lang ist der Film „Avengers: Endgame“?', 181, 10, 10000, 'log', 'Minuten', 'Er war 2019 der erfolgreichste Film des Jahres.'),
  P('lange', 'Wie lang ist „Hey Jude“ von den Beatles?', 431, 10, 10000, 'log', 'Sekunden', 'Allein das „Na-na-na“ am Ende dauert etwa vier Minuten.'),
];

// Bestehende Fragen den Themen-Tagen zuordnen
const THEME_TAGS = {
  sport: ['erste Fußball-Weltmeisterschaft', 'Olympischen Spiele der Neuzeit', 'Wie lang ist ein Marathon', 'Fußballfeld laut FIFA', 'Signal Iduna', 'offizieller Fußball', 'Usain Bolt', 'Basketball in der NBA', 'längste Tennismatch', 'Neymars Wechsel', 'zum ersten Mal Fußball-Weltmeister', 'Spieltag der Fußball-Bundesliga', 'Rugby-Union', 'Tischtennisplatte', 'Basketballkorb', 'Wayde van Niekerk', 'Handballspiel', 'Shohei Ohtani', 'Jude Bellingham'],
  pop: ['„Star Wars“', 'Harry-Potter-Roman', 'Video auf YouTube', 'Vollversion von Minecraft', 'Album der Beatles', 'Sendung mit der Maus', 'Rock am Ring', 'Gameboy', '„Titanic“ von 1997', 'Nintendo Switch 2', 'erste PlayStation', '„Der Herr der Ringe', '„Tatort“', 'Monopoly', 'Super Bowl'],
};
const tag = q => { for (const [t, keys] of Object.entries(THEME_TAGS)) if (!q.theme && keys.some(k => q.q.includes(k))) return { ...q, theme: t }; return q; };

let PHOTOS = [], PHOTO_START = '2099-01-01';
try { const m = await import('./photos.js'); PHOTOS = m.PHOTOS || []; PHOTO_START = m.PHOTO_START || PHOTO_START; } catch { PHOTOS = []; }
export const HAS_PHOTOS = () => PHOTOS.length > 0;

let RAW5 = [];
try { RAW5 = (await import('./questions_w5.js')).RAW5 || []; } catch { RAW5 = []; }
let RAW7 = [];
try { RAW7 = (await import('./questions_w7.js')).RAW7 || []; } catch { RAW7 = []; }
// Achte Welle: Jugend und Popkultur (A), Sport und Alltag (B), Wissen und Geschichte (C)
const load8 = async (f, k) => { try { return (await import(f))[k] || []; } catch { return []; } };
const RAW8A = await load8('./questions_w8a.js', 'RAW8A'), RAW8B = await load8('./questions_w8b.js', 'RAW8B'), RAW8C = await load8('./questions_w8c.js', 'RAW8C');
const RAW9D = await load8('./questions_w9d.js', 'RAW9D'), RAW9E = await load8('./questions_w9e.js', 'RAW9E');
const RAW10F = await load8('./questions_w10f.js', 'RAW10F'), RAW10G = await load8('./questions_w10g.js', 'RAW10G'), RAW10H = await load8('./questions_w10h.js', 'RAW10H'), RAW10I = await load8('./questions_w10i.js', 'RAW10I');

// ---------------- Ausgewogene Skalen ----------------
// Die Antwort liegt je Frage an einer festen, pseudozufälligen Stelle zwischen 15 und 85 % des Maßbands,
// damit „einfach die Mitte nehmen“ nicht hilft. Log-Skalen umfassen einheitlich 4 Zehnerpotenzen,
// Jahres-Skalen je nach Epoche 150 bis 2000 Jahre (Obergrenze 2040).
const NICE = [1, 2, 2.5, 5];
function niceLog(v) {
  const e = Math.floor(Math.log10(v)); let best = 10 ** e, bd = Infinity;
  for (let k = e - 1; k <= e + 1; k++) for (const n of NICE) { const c = n * 10 ** k, d = Math.abs(Math.log10(c / v)); if (d < bd) { bd = d; best = c; } }
  return +best.toPrecision(3);
}
function balance(q) {
  if (q.balanced === false) return q;
  if (q.unit === '%') return { ...q, scale: 'lin', min: 0, max: 100 };
  const u = (hashStr('pos-' + q.id) % 10000) / 10000, p = 0.15 + 0.7 * u;
  if (q.scale === 'log' && q.a > 0) {
    const min = niceLog(q.a / 10 ** (4 * p));
    return { ...q, min, max: +(min * 1e4).toPrecision(3) };
  }
  if (q.unit === 'year') {
    const S = q.a >= 1800 ? 150 : q.a >= 1000 ? 400 : q.a >= 0 ? 1000 : 2000;
    const r = S >= 1000 ? 100 : 10;
    let min = Math.round((q.a - S * p) / r) * r;
    if (min + S > 2040) min = 2040 - S;
    if (min > q.a) min -= r; if (min + S < q.a) min += r;
    return { ...q, min, max: min + S };
  }
  if (q.scale === 'lin') {
    // z. B. Temperaturen oder Lebensalter: Spanne ca. 1,5-fache Antwort, mindestens 40
    const raw = Math.max(40, Math.abs(q.a) * 1.5), mag = 10 ** Math.floor(Math.log10(raw));
    const S = Math.ceil(raw / mag) * mag, r = S >= 1000 ? 50 : S >= 200 ? 10 : 5;
    let min = Math.round((q.a - S * p) / r) * r;
    if (q.a >= 0 && min < 0 && q.unit !== '°C') min = 0;
    min = min + 0 || 0;
    if (min > q.a) min -= r; if (min + S < q.a) min += r;
    return { ...q, min, max: min + S };
  }
  return q;
}

// Feste Nummernbereiche: Grundfragen 1–334, Fotos ab 1001, Wellen ab 2001, 3001, 4001–6001, 7001/8001 (Welle 9), 9001–12001 (Welle 10), Community-Fragen ab 100001.
// Neue Fragen und Fotos immer hinten anhängen, dann ändern sich weder Nummern noch bestehende Tagesrätsel.
export const QUESTIONS = [
  ...[...RAW.map(q => ({ ...q, wave: 1 })), ...RAW2.map(q => ({ ...q, wave: 2 })), ...RAW3.map(q => ({ ...q, wave: 3 }))].map((q, i) => ({ id: i + 1, ...tag(q) })),
  ...PHOTOS.map((q, i) => ({ id: 1001 + i, ...q, wave: q.wave || 4 })),
  ...RAW5.map((q, i) => { const { en, ...rest } = q; return { id: 2001 + i, ...rest, q_en: en?.q, f_en: en?.f, wave: 6 }; }),
  ...RAW7.map((q, i) => { const { en, ...rest } = q; return { id: 3001 + i, ...rest, q_en: en?.q, f_en: en?.f, wave: 7 }; }),
  ...[[RAW8A, 4001], [RAW8B, 5001], [RAW8C, 6001]].flatMap(([list, start]) => list.map((q, i) => { const { en, ...rest } = q; return { id: start + i, ...rest, q_en: en?.q, f_en: en?.f, wave: 8 }; })),
  ...[[RAW9D, 7001], [RAW9E, 8001]].flatMap(([list, start]) => list.map((q, i) => { const { en, ...rest } = q; return { id: start + i, ...rest, q_en: en?.q, f_en: en?.f, wave: 9 }; })),
  ...[[RAW10F, 9001], [RAW10G, 10001], [RAW10H, 11001], [RAW10I, 12001]].flatMap(([list, start]) => list.map((q, i) => { const { en, ...rest } = q; return { id: start + i, ...rest, q_en: en?.q, f_en: en?.f, wave: 10 }; })),
].map(balance);

// ---------- Hilfsfunktionen (Client & Server) ----------
export function hashStr(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
export function shuffle(arr, rand) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export const LAUNCH = '2026-11-28';
export function dayIndex(dateStr) { return Math.round((Date.parse(dateStr + 'T00:00:00Z') - Date.parse(LAUNCH + 'T00:00:00Z')) / 864e5); }

// ---------------- Tagesrätsel ----------------
// Tag 0 (#1) nutzt den ursprünglichen Plan. Ab #2: sonntags Sport, freitags Popkultur,
// sonst 4 Kategorien im Wechsel plus eine Foto-Frage in der Mitte. Jeder Topf wird der Reihe nach aufgebraucht.
function legacyDaily(dateStr) {
  const d = dayIndex(dateStr);
  const skip = CAT_ORDER[((d % 6) + 6) % 6];
  return CAT_ORDER.filter(c => c !== skip).map(c => {
    const pool = [1, 2].flatMap(w => shuffle(QUESTIONS.filter(q => q.cat === c && q.wave === w), rng(hashStr((w === 1 ? 'spanne-' : 'spanne-w' + w + '-') + c))));
    return pool[((d % pool.length) + pool.length) % pool.length];
  });
}
export const THEMES = { 0: 'sport', 5: 'pop' };
export const THEME_LABEL = { sport: 'Sport-Sonntag', pop: 'Popkultur-Freitag' };
const addDaysStr = (s, n) => { const d = new Date(Date.parse(s + 'T12:00:00Z') + n * 864e5); return d.toISOString().slice(0, 10); };
const weekday = s => new Date(s + 'T12:00:00Z').getUTCDay();
let POOLS = null;
function pools() {
  if (POOLS) return POOLS;
  const legacy = new Set(legacyDaily(LAUNCH).map(q => q.id));
  const waves = [...new Set(QUESTIONS.map(q => q.wave))].sort((a, b) => a - b);
  const mk = (key, f) => waves.flatMap(w => shuffle(QUESTIONS.filter(q => q.wave === w && f(q) && !legacy.has(q.id)), rng(hashStr('pool-' + key + '-w' + w))));
  POOLS = {};
  for (const c of CAT_ORDER2) POOLS['cat:' + c] = mk(c, q => q.cat === c && !q.theme && !q.img);
  POOLS['theme:sport'] = mk('sport', q => q.theme === 'sport' && !q.img);
  POOLS['theme:pop'] = mk('pop', q => q.theme === 'pop' && !q.img);
  POOLS.photo = mk('photo', q => !!q.img);
  return POOLS;
}
export function dailyPlan(dateStr) {
  const d = dayIndex(dateStr);
  if (d <= 0) return { kind: 'legacy' };
  const theme = THEMES[weekday(dateStr)];
  if (theme) return { kind: 'theme', theme, keys: Array(5).fill('theme:' + theme) };
  const photo = pools().photo.length > 0 && dateStr >= PHOTO_START;
  const n = photo ? 4 : 5;
  const order = dateStr >= NEWCAT_START && pools()['cat:alt'].length && pools()['cat:heiss'].length ? CAT_ORDER2 : CAT_ORDER;
  const pick = new Set(Array.from({ length: n }, (_, i) => order[(i + d) % order.length]));
  const keys = order.filter(c => pick.has(c)).map(c => 'cat:' + c);
  if (photo) keys.splice(2, 0, 'photo');
  return { kind: 'mix', keys };
}
function seqDaily(dateStr) {
  const d = dayIndex(dateStr);
  if (d <= 0) return legacyDaily(dateStr);
  const P = pools(), used = {};
  for (let k = 1; k < d; k++) for (const key of dailyPlan(addDaysStr(LAUNCH, k)).keys) used[key] = (used[key] || 0) + 1;
  return dailyPlan(dateStr).keys.map(key => { const pool = P[key], i = used[key] = (used[key] || 0) + 1; return pool[(i - 1) % pool.length]; });
}

// Ab MIX_START mischt das Tagesrätsel alle Fragen (alt und neu) statt die Wellen der Reihe nach aufzubrauchen.
// Jede Frage kommt erst wieder, wenn alle anderen ihres Topfs dran waren. Frühere Tage bleiben unverändert.
// Damit spätere Fragen-Wellen bereits gespielte Tage nicht verändern, ist jede Welle erst ab einem festen Datum dabei:
// neue Wellen hier mit ihrem Startdatum eintragen (nie ein Datum in der Vergangenheit).
export const MIX_START = '2026-12-05';
export const WAVE_FROM = {};
// Wellen bis 10 sind ab MIX_START dabei, spätere erst ab ihrem Eintrag in WAVE_FROM
const waveFrom = w => w <= 10 ? MIX_START : (WAVE_FROM[w] || '9999-12-31');
const KEY_TEST = { photo: q => !!q.img, 'theme:sport': q => q.theme === 'sport' && !q.img, 'theme:pop': q => q.theme === 'pop' && !q.img };
const keyTest = key => KEY_TEST[key] || (q => q.cat === key.slice(4) && !q.theme && !q.img);
let MIX = null;
function mixDaily(dateStr) {
  if (!MIX) {
    const used = new Set();
    for (let s = LAUNCH; s < MIX_START; s = addDaysStr(s, 1)) for (const q of seqDaily(s)) used.add(q.id);
    MIX = { upto: addDaysStr(MIX_START, -1), used, last: new Map(), out: new Map(), cands: {} };
  }
  while (MIX.upto < dateStr) {
    const s = MIX.upto = addDaysStr(MIX.upto, 1), day = [];
    for (const key of dailyPlan(s).keys) {
      const all = (MIX.cands[key] ||= QUESTIONS.filter(q => !q.dup && !q.community && keyTest(key)(q)));
      const avail = all.filter(q => waveFrom(q.wave) <= s && !day.includes(q));
      let pool = avail.filter(q => !MIX.used.has(q.id));
      if (!pool.length) { for (const q of avail) MIX.used.delete(q.id); pool = avail; }
      // höchstens zwei Fragen derselben Kategorie pro Tag (wichtig an Thementagen)
      const varied = pool.filter(q => day.filter(x => x.cat === q.cat).length < 2);
      if (varied.length) pool = varied;
      let best = null, bh = Infinity;
      for (const q of pool) { const h = hashStr('mix-' + s + '-' + q.id); if (h < bh) { bh = h; best = q; } }
      if (best) { day.push(best); MIX.used.add(best.id); }
    }
    MIX.out.set(s, day);
  }
  return MIX.out.get(dateStr);
}
export function dailyQuestions(dateStr) {
  return dateStr >= MIX_START ? mixDaily(dateStr) : seqDaily(dateStr);
}

// Skalen: Position 0..1 <-> Wert
export function toPos(q, v) { return q.scale === 'log' ? (Math.log(v) - Math.log(q.min)) / (Math.log(q.max) - Math.log(q.min)) : (v - q.min) / (q.max - q.min); }
export function fromPos(q, p) { p = Math.min(1, Math.max(0, p)); return q.scale === 'log' ? Math.exp(Math.log(q.min) + p * (Math.log(q.max) - Math.log(q.min))) : q.min + p * (q.max - q.min); }

// Runden: Jahreszahlen ganzzahlig, Log-Werte auf 3 signifikante Stellen (min. so genau wie die Antwort)
export function roundVal(q, v) {
  if (q.scale === 'lin') return Math.round(v);
  const mag = Math.floor(Math.log10(Math.abs(v) || 1));
  const sig = Math.pow(10, mag - 2);
  const minStep = Math.pow(10, -q.dec);
  const step = Math.max(Math.min(sig, 1e9), minStep);
  return Math.round(v / step) * step;
}

// Punkte: Treffer = 1000 * (1 - Breite)^3, Breite als Anteil der Skala
export function scoreRange(q, lo, hi) {
  const hit = lo <= q.a + 1e-9 && hi >= q.a - 1e-9;
  const w = Math.max(0, toPos(q, hi) - toPos(q, lo));
  const pts = hit ? Math.round(1000 * Math.pow(1 - Math.min(1, w), 3)) : 0;
  return { hit, w, pts };
}
export function potential(q, lo, hi) { const w = Math.max(0, toPos(q, hi) - toPos(q, lo)); return Math.round(1000 * Math.pow(1 - Math.min(1, w), 3)); }

// ---------------- Tagesmodus „Zeitstrahl“ ----------------
// Jeden Tag 6 Ereignisse (Jahresfragen) für alle gleich; man bringt sie in die zeitliche Reihenfolge.
export const ZEIT_START = '2026-12-02';
export function zeitNo(dateStr) { return Math.round((Date.parse(dateStr + 'T00:00:00Z') - Date.parse(ZEIT_START + 'T00:00:00Z')) / 864e5) + 1; }
export function timelineEvents(dateStr) {
  const r = rng(hashStr('zeit-' + dateStr));
  const used = new Set(dailyQuestions(dateStr).map(q => q.id));
  // feste Auswahlmenge (Wellen bis 9), damit spätere neue Fragen bereits gespielte Tage nicht verändern
  const cand = shuffle(QUESTIONS.filter(q => q.unit === 'year' && !q.img && !q.community && q.wave <= 9 && !used.has(q.id)), r);
  const pick = [];
  for (const q of cand) {
    if (pick.every(p => Math.abs(p.a - q.a) >= 3)) pick.push(q);
    if (pick.length === 6) break;
  }
  // Anzeige-Reihenfolge gemischt, aber nie schon richtig sortiert
  let shown = shuffle(pick, r);
  const sorted = [...pick].sort((a, b) => a.a - b.a);
  if (shown.every((q, i) => q.id === sorted[i].id)) shown = [...shown.slice(1), shown[0]];
  return shown;
}
// Punkte: Anteil der richtig geordneten Paare (max. 1000), dazu je Position grün/gelb/rot
export function timelineScore(events, orderIds) {
  const byId = new Map(events.map(q => [q.id, q]));
  const list = orderIds.map(id => byId.get(id));
  if (list.length !== events.length || list.some(q => !q) || new Set(orderIds).size !== orderIds.length) return null;
  let good = 0, total = 0;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { total++; if (list[i].a <= list[j].a) good++; }
  const sorted = [...events].sort((a, b) => a.a - b.a).map(q => q.id);
  const marks = list.map((q, i) => q.id === sorted[i] ? 2 : Math.abs(sorted.indexOf(q.id) - i) === 1 ? 1 : 0);
  return { score: Math.round(1000 * good / total), marks, perfect: good === total };
}
