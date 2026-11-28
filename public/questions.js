// Fragendatenbank für SPANNE.
// Jede Frage: kategorie, frage, antwort, skala-min, skala-max, skala ('lin'|'log'), einheit, fakt, dezimalstellen
export const CATS = {
  wann:   { label: 'Wann?',       color: '#e4002b' },
  weit:   { label: 'Wie weit?',   color: '#0057b8' },
  viele:  { label: 'Wie viele?',  color: '#00875a' },
  gross:  { label: 'Wie groß?',   color: '#7a3cff' },
  teuer:  { label: 'Wie teuer?',  color: '#d35400' },
  lange:  { label: 'Wie lange?',  color: '#0b7285' },
};
export const CAT_ORDER = ['wann', 'weit', 'viele', 'gross', 'teuer', 'lange'];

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

export const QUESTIONS = RAW.map((q, i) => ({ id: i + 1, ...q }));

// ---------- Hilfsfunktionen (Client & Server) ----------
export function hashStr(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
export function shuffle(arr, rand) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export const LAUNCH = '2026-11-28';
export function dayIndex(dateStr) { return Math.round((Date.parse(dateStr + 'T00:00:00Z') - Date.parse(LAUNCH + 'T00:00:00Z')) / 864e5); }

// Tagesrätsel: 5 Fragen aus 5 von 6 Kategorien, ohne Wiederholung, bis eine Kategorie durch ist.
export function dailyQuestions(dateStr) {
  const d = dayIndex(dateStr);
  const skip = CAT_ORDER[((d % 6) + 6) % 6];
  return CAT_ORDER.filter(c => c !== skip).map(c => {
    const pool = shuffle(QUESTIONS.filter(q => q.cat === c), rng(hashStr('spanne-' + c)));
    return pool[((d % pool.length) + pool.length) % pool.length];
  });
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
