# Kafejnīca „Pupiņa” — pasūtījumu lietotne

## Par projektu

„Pupiņa” ir vienkārša kafejnīcas pasūtījumu tīmekļa lietotne. Klients pārlūkā apskata pieejamos ēdienus, izvēlas daudzumu, ievada savu vārdu un nosūta pasūtījumu. Pēc pasūtījuma numura var pārbaudīt tā statusu. Barista statusu maina ar REST API; atsevišķas baristas saskarnes nav.

## Nepieciešamā programmatūra

- Python 3
- `pip`, lai uzstādītu Python atkarību
- Flask 3.0 vai jaunāks (norādīts `requirements.txt`)

SQLite un `sqlite3` ir iekļauti Python standarta bibliotēkā, tāpēc SQLite nav jāuzstāda atsevišķi. Saskarnei nav vajadzīgas ārējas JavaScript bibliotēkas.

### Atkarību uzstādīšana

Atver termināli projekta saknes mapē un izpildi:

```text
python -m pip install -r requirements.txt
```

## Lietotnes palaišana

Projekta saknes mapē izpildi:

```text
python app.py
```

Pēc tam pārlūkā atver [http://127.0.0.1:5000](http://127.0.0.1:5000). Ja `kafejnica.db` vēl nav izveidots, lietotne to izveido, izpildot `shema.sql` un pēc tam `sakuma_dati.sql`.

## Testu palaišana

Visi 26 testi:

```text
python testi.py
```

Atsevišķas testu grupas:

```text
python testi.py db
python testi.py sql
python testi.py api
python testi.py ui
```

Lai izpildītu SQL vaicājumu ar sākuma datiem, piemēram, pirmo ēdienkartes vaicājumu:

```text
python palaist_sql.py vaicajumi/v1.sql
```

## Failu un mapju struktūra

```text
.
├── README.md
├── AGENTS.md
├── app.py
├── .gitignore
├── palaist_sql.py
├── prasibas.md
├── requirements.txt
├── sakuma_dati.sql
├── shema.sql
├── testi.py
├── kafejnica.db
├── static/
│   ├── app.js
│   ├── index.html
│   └── style.css
└── vaicajumi/
    ├── v1.sql
    ├── v2.sql
    └── v3.sql
```

- `app.py` — Flask serveris, kas apkalpo tīmekļa lapu un REST API.
- `static/index.html`, `static/style.css`, `static/app.js` — lapas saturs, noformējums un pārlūka darbības.
- `shema.sql` — izveido SQLite tabulas un to ierobežojumus.
- `sakuma_dati.sql` — sākuma ēdienkarte un pasūtījumu dati.
- `vaicajumi/v1.sql`–`v3.sql` — ēdienkartes, pasūtījumu kopsummu un populārāko ēdienu vaicājumi.
- `kafejnica.db` — lokālais SQLite datubāzes fails; ja tā nav, lietotne to izveido. `.gitignore` nosaka, ka šo ģenerēto failu Git neglabā.
- `testi.py` — projekta automātiskie testi.
- `palaist_sql.py` — izpilda vienu SQL vaicājumu ar svaigu datubāzi atmiņā.
- `requirements.txt` — Python atkarību saraksts (Flask).
- `prasibas.md` — projekta funkciju un tehniskās prasības.
- `AGENTS.md` — projekta darba un pārbaudes norādījumi.
- `.gitignore` — norāda failus, kurus Git neiekļauj, tostarp datubāzi un Python kešatmiņu.

## REST API

API pieprasījumi un atbildes ir JSON formātā. Kļūdu atbildēs ir lauks `kluda` ar paskaidrojumu latviešu valodā.

| HTTP metode | Adrese | Funkcionalitāte | Statusa kodi |
|---|---|---|---|
| `GET` | `/api/edieni` | Atgriež pieejamos ēdienus ar ID, nosaukumu, kategoriju un cenu centos; sakārto pēc kategorijas un cenas. | `200` |
| `POST` | `/api/pasutijumi` | Izveido pasūtījumu. Pārbauda klienta vārdu, ēdienus un daudzumus; atkārtotas viena ēdiena rindas apvieno. | `201` — izveidots; `400` — nederīgs pieprasījums |
| `GET` | `/api/pasutijumi/<id>` | Atgriež pasūtījumu, tā rindas, cenas pasūtīšanas brīdī un kopsummu. | `200` — atrasts; `404` — nav atrasts |
| `PATCH` | `/api/pasutijumi/<id>` | Maina pasūtījuma statusu tikai par vienu soli uz priekšu: `jauns` → `gatavo` → `gatavs` → `izsniegts`. | `200` — mainīts; `400` — neatļauta statusa maiņa; `404` — pasūtījums nav atrasts |

Šajā mācību projektā statusa maiņas API nav aizsargāts ar lietotāju autentifikāciju.
