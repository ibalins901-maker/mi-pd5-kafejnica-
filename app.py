import sqlite3
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory


PROJEKTA_MAPE = Path(__file__).resolve().parent
app = Flask(__name__, static_folder=None)
app.config["KAFEJNICA_DB"] = "kafejnica.db"


def inicializet_db():
    db_path = Path(app.config["KAFEJNICA_DB"])
    if db_path.exists():
        return

    shema = (PROJEKTA_MAPE / "shema.sql").read_text(encoding="utf-8")
    sakuma_dati = (PROJEKTA_MAPE / "sakuma_dati.sql").read_text(encoding="utf-8")
    db = sqlite3.connect(db_path)
    try:
        db.execute("PRAGMA foreign_keys = ON")
        db.executescript("BEGIN;\n" + shema + "\n" + sakuma_dati + "\nCOMMIT;")
    finally:
        db.close()


def atvert_db():
    inicializet_db()
    db = sqlite3.connect(app.config["KAFEJNICA_DB"])
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys = ON")
    return db


def kludas_atbilde(teksts, statuss):
    return jsonify({"kluda": teksts}), statuss


def _nolasit_id(vertiba):
    try:
        pasutijuma_id = int(vertiba)
    except (TypeError, ValueError):
        return None
    if pasutijuma_id < 1:
        return None
    return pasutijuma_id


@app.get("/")
def sakums():
    return send_from_directory(PROJEKTA_MAPE / "static", "index.html")


@app.get("/style.css")
def style_css():
    return send_from_directory(PROJEKTA_MAPE / "static", "style.css")


@app.get("/app.js")
def app_js():
    return send_from_directory(PROJEKTA_MAPE / "static", "app.js")


@app.get("/api/edieni")
def get_edieni():
    db = atvert_db()
    try:
        edieni = db.execute(
            """
            SELECT id, nosaukums, kategorija, cena_centi
            FROM edieni
            WHERE pieejams = ?
            ORDER BY kategorija ASC, cena_centi ASC
            """,
            (1,),
        ).fetchall()
        return jsonify([dict(ediena) for ediena in edieni])
    finally:
        db.close()


def post_pasutijumi():
    dati = request.get_json(silent=True)
    if not isinstance(dati, dict):
        return kludas_atbilde("Pieprasījumam jābūt JSON objektam.", 400)

    klients = dati.get("klients")
    if not isinstance(klients, str) or not klients.strip():
        return kludas_atbilde("Jānorāda klienta vārds.", 400)
    if len(klients) > 40:
        return kludas_atbilde("Klienta vārds nedrīkst pārsniegt 40 rakstzīmes.", 400)

    rindas = dati.get("rindas")
    if not isinstance(rindas, list) or not rindas:
        return kludas_atbilde("Jānorāda vismaz viena pasūtījuma rinda.", 400)

    apvienotas_rindas = {}
    for rinda in rindas:
        if not isinstance(rinda, dict):
            return kludas_atbilde("Katrai pasūtījuma rindai jābūt objektam.", 400)

        ediena_id = rinda.get("ediena_id")
        daudzums = rinda.get("daudzums")
        if type(ediena_id) is not int or ediena_id < 1:
            return kludas_atbilde("Ēdiena ID nav derīgs.", 400)
        if type(daudzums) is not int or not 1 <= daudzums <= 10:
            return kludas_atbilde("Daudzumam jābūt veselam skaitlim no 1 līdz 10.", 400)

        apvienotas_rindas[ediena_id] = apvienotas_rindas.get(ediena_id, 0) + daudzums
        if apvienotas_rindas[ediena_id] > 10:
            return kludas_atbilde("Viena ēdiena kopējais daudzums nedrīkst pārsniegt 10.", 400)

    db = atvert_db()
    try:
        with db:
            db.execute("BEGIN IMMEDIATE")

            cenas = {}
            for ediena_id in apvienotas_rindas:
                ediens = db.execute(
                    "SELECT cena_centi FROM edieni WHERE id = ? AND pieejams = ?",
                    (ediena_id, 1),
                ).fetchone()
                if ediens is None:
                    return kludas_atbilde("Ēdiens neeksistē vai nav pieejams.", 400)
                cenas[ediena_id] = ediens["cena_centi"]

            kursors = db.execute(
                "INSERT INTO pasutijumi (klients, statuss) VALUES (?, ?)",
                (klients, "jauns"),
            )
            pasutijuma_id = kursors.lastrowid

            for ediena_id, daudzums in apvienotas_rindas.items():
                db.execute(
                    """
                    INSERT INTO pasutijuma_rindas
                        (pasutijuma_id, ediena_id, daudzums, cena_centi)
                    VALUES (?, ?, ?, ?)
                    """,
                    (pasutijuma_id, ediena_id, daudzums, cenas[ediena_id]),
                )

        kopsumma_centi = sum(
            daudzums * cenas[ediena_id]
            for ediena_id, daudzums in apvienotas_rindas.items()
        )
        return jsonify(
            {
                "id": pasutijuma_id,
                "klients": klients,
                "statuss": "jauns",
                "kopsumma_centi": kopsumma_centi,
            }
        ), 201
    finally:
        db.close()


app.add_url_rule("/api/pasutijumi", view_func=post_pasutijumi, methods=["POST"])


def iegut_pasutijumu(pasutijuma_id):
    db = atvert_db()
    try:
        pasutijums = db.execute(
            """
            SELECT id, klients, statuss, izveidots
            FROM pasutijumi
            WHERE id = ?
            """,
            (pasutijuma_id,),
        ).fetchone()
        if pasutijums is None:
            return None

        rindas = db.execute(
            """
            SELECT edieni.nosaukums, pasutijuma_rindas.daudzums,
                   pasutijuma_rindas.cena_centi
            FROM pasutijuma_rindas
            JOIN edieni ON edieni.id = pasutijuma_rindas.ediena_id
            WHERE pasutijuma_rindas.pasutijuma_id = ?
            ORDER BY pasutijuma_rindas.id ASC
            """,
            (pasutijuma_id,),
        ).fetchall()
        rindas_json = [dict(rinda) for rinda in rindas]
        kopsumma_centi = sum(
            rinda["daudzums"] * rinda["cena_centi"] for rinda in rindas_json
        )
        return {
            "id": pasutijums["id"],
            "klients": pasutijums["klients"],
            "statuss": pasutijums["statuss"],
            "izveidots": pasutijums["izveidots"],
            "rindas": rindas_json,
            "kopsumma_centi": kopsumma_centi,
        }
    finally:
        db.close()


@app.get("/api/pasutijumi/<pasutijuma_id>")
def get_pasutijums(pasutijuma_id):
    pasutijuma_id = _nolasit_id(pasutijuma_id)
    if pasutijuma_id is None:
        return kludas_atbilde("Pasūtījums nav atrasts.", 404)

    pasutijums = iegut_pasutijumu(pasutijuma_id)
    if pasutijums is None:
        return kludas_atbilde("Pasūtījums nav atrasts.", 404)
    return jsonify(pasutijums), 200


@app.patch("/api/pasutijumi/<pasutijuma_id>")
def patch_pasutijums(pasutijuma_id):
    pasutijuma_id = _nolasit_id(pasutijuma_id)
    if pasutijuma_id is None:
        return kludas_atbilde("Pasūtījums nav atrasts.", 404)

    dati = request.get_json(silent=True)
    if not isinstance(dati, dict):
        return kludas_atbilde("Pieprasījumam jābūt JSON objektam.", 400)
    jaunais_statuss = dati.get("statuss")

    nakamais_statuss = {
        "jauns": "gatavo",
        "gatavo": "gatavs",
        "gatavs": "izsniegts",
    }

    db = atvert_db()
    try:
        with db:
            db.execute("BEGIN IMMEDIATE")
            pasutijums = db.execute(
                "SELECT statuss FROM pasutijumi WHERE id = ?",
                (pasutijuma_id,),
            ).fetchone()
            if pasutijums is None:
                return kludas_atbilde("Pasūtījums nav atrasts.", 404)

            if nakamais_statuss.get(pasutijums["statuss"]) != jaunais_statuss:
                return kludas_atbilde("Pasūtījuma statusa maiņa nav atļauta.", 400)

            db.execute(
                "UPDATE pasutijumi SET statuss = ? WHERE id = ?",
                (jaunais_statuss, pasutijuma_id),
            )
    finally:
        db.close()

    atjaunots_pasutijums = iegut_pasutijumu(pasutijuma_id)
    return jsonify(atjaunots_pasutijums), 200


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000)
