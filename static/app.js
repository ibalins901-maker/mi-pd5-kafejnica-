const SERVERA_KLUDA = "Neizdevās sazināties ar serveri. Lūdzu, mēģiniet vēlreiz.";

const forma = document.getElementById("pasutijuma-forma");
const edienkartesSaturs = document.getElementById("edienkartes-saturs");
const edienkartesIeladesZinojums = document.getElementById("edienkartes-ielades-zinojums");
const klientaLauks = document.getElementById("klients");
const kopsummasTeksts = document.getElementById("kopsumma");
const pasutijumaPazinojums = document.getElementById("pasutijuma-pazinojums");
const pasutitPoga = document.getElementById("pasutit-poga");
const statusaForma = document.getElementById("statusa-forma");
const pasutijumaNumurs = document.getElementById("pasutijuma-numurs");
const statusaRezultats = document.getElementById("statusa-rezultats");

async function pieprasijums(url, opcijas) {
  let atbilde;
  try {
    atbilde = await fetch(url, opcijas);
  } catch {
    throw new Error(SERVERA_KLUDA);
  }

  let dati;
  try {
    dati = await atbilde.json();
  } catch {
    throw new Error("Servera atbilde nav derīgā JSON formātā.");
  }

  return { atbilde, dati };
}

function formatetNaudu(centi) {
  const veseliEiro = Math.floor(centi / 100);
  const atlikusieCenti = String(centi % 100).padStart(2, "0");
  return `${veseliEiro},${atlikusieCenti} €`;
}

function raditPazinojumu(elements, teksts, irKluda) {
  elements.textContent = teksts;
  elements.classList.toggle("pazinojums-kluda", irKluda);
  elements.classList.toggle("pazinojums-veiksme", Boolean(teksts) && !irKluda);
}

function atjaunotKopsummu() {
  const daudzumaLauki = edienkartesSaturs.querySelectorAll(".daudzums");
  let summa = 0;

  daudzumaLauki.forEach((lauks) => {
    const daudzums = Number(lauks.value);
    const cena = Number(lauks.dataset.cenaCenti);
    if (Number.isInteger(daudzums) && daudzums >= 0 && daudzums <= 10) {
      summa += daudzums * cena;
    }
  });

  kopsummasTeksts.textContent = `Kopā: ${formatetNaudu(summa)}`;
}

function izveidotEdienaKarti(ediena) {
  const karte = document.createElement("article");
  karte.className = "ediena-karte";

  const nosaukums = document.createElement("h4");
  nosaukums.textContent = ediena.nosaukums;

  const cena = document.createElement("p");
  cena.className = "ediena-cena";
  cena.textContent = formatetNaudu(ediena.cena_centi);

  const daudzumaLabel = document.createElement("label");
  daudzumaLabel.className = "daudzuma-lauks";
  daudzumaLabel.append("Daudzums");

  const daudzumaLauks = document.createElement("input");
  daudzumaLauks.className = "daudzums";
  daudzumaLauks.type = "number";
  daudzumaLauks.min = "0";
  daudzumaLauks.max = "10";
  daudzumaLauks.step = "1";
  daudzumaLauks.value = "0";
  daudzumaLauks.dataset.edienaId = String(ediena.id);
  daudzumaLauks.dataset.cenaCenti = String(ediena.cena_centi);
  daudzumaLauks.setAttribute("aria-label", `Daudzums: ${ediena.nosaukums}`);
  daudzumaLauks.addEventListener("input", atjaunotKopsummu);
  daudzumaLabel.append(daudzumaLauks);

  karte.append(nosaukums, cena, daudzumaLabel);
  return karte;
}

function raditEdienkarti(edieni) {
  const grupas = new Map();
  edieni.forEach((ediens) => {
    if (!grupas.has(ediens.kategorija)) {
      grupas.set(ediens.kategorija, []);
    }
    grupas.get(ediens.kategorija).push(ediens);
  });

  const fragments = document.createDocumentFragment();
  grupas.forEach((grupasEdieni, kategorija) => {
    const sadala = document.createElement("section");
    sadala.className = "kategorija";

    const virsraksts = document.createElement("h3");
    virsraksts.textContent = kategorija;

    const saraksts = document.createElement("div");
    saraksts.className = "edienu-saraksts";
    grupasEdieni.forEach((ediens) => {
      saraksts.append(izveidotEdienaKarti(ediens));
    });

    sadala.append(virsraksts, saraksts);
    fragments.append(sadala);
  });

  edienkartesSaturs.replaceChildren(fragments);
  edienkartesIeladesZinojums.textContent = edieni.length ? "" : "Ēdienkarte pašlaik ir tukša.";
  atjaunotKopsummu();
}

async function ieladetEdienkarti() {
  try {
    const { atbilde, dati } = await pieprasijums("/api/edieni");
    if (!atbilde.ok) {
      throw new Error(dati.kluda || "Neizdevās ielādēt ēdienkarti.");
    }
    if (!Array.isArray(dati)) {
      throw new Error("Servera atbilde par ēdienkarti nav derīga.");
    }
    raditEdienkarti(dati);
  } catch (kluda) {
    edienkartesIeladesZinojums.textContent = kluda.message;
    edienkartesIeladesZinojums.classList.add("pazinojums-kluda");
  }
}

forma.addEventListener("submit", async (notikums) => {
  notikums.preventDefault();
  raditPazinojumu(pasutijumaPazinojums, "", false);

  const klients = klientaLauks.value;
  if (!klients.trim()) {
    raditPazinojumu(pasutijumaPazinojums, "Lūdzu, ievadiet klienta vārdu.", true);
    klientaLauks.focus();
    return;
  }

  const rindas = Array.from(edienkartesSaturs.querySelectorAll(".daudzums"))
    .map((lauks) => ({
      ediena_id: Number(lauks.dataset.edienaId),
      daudzums: Number(lauks.value || "0"),
    }))
    .filter((rinda) => rinda.daudzums > 0);

  if (rindas.length === 0) {
    raditPazinojumu(
      pasutijumaPazinojums,
      "Lūdzu, izvēlieties vismaz vienu ēdienu.",
      true,
    );
    return;
  }

  pasutitPoga.disabled = true;
  pasutitPoga.textContent = "Pasūtījumu nosūta…";
  try {
    const { atbilde, dati } = await pieprasijums("/api/pasutijumi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ klients, rindas }),
    });

    if (!atbilde.ok) {
      throw new Error(dati.kluda || "Pasūtījumu neizdevās izveidot.");
    }

    raditPazinojumu(
      pasutijumaPazinojums,
      `Pasūtījums Nr. ${dati.id} pieņemts. Kopā ${formatetNaudu(dati.kopsumma_centi)}.`,
      false,
    );
    forma.reset();
    edienkartesSaturs.querySelectorAll(".daudzums").forEach((lauks) => {
      lauks.value = "0";
    });
    atjaunotKopsummu();
  } catch (kluda) {
    raditPazinojumu(pasutijumaPazinojums, kluda.message, true);
  } finally {
    pasutitPoga.disabled = false;
    pasutitPoga.textContent = "Pasūtīt";
  }
});

function raditPasutijumu(pasutijums) {
  statusaRezultats.replaceChildren();

  const kopsavilkums = document.createElement("p");
  kopsavilkums.className = "statusa-kopsavilkums";
  kopsavilkums.textContent = `Pasūtījums Nr. ${pasutijums.id} — ${pasutijums.statuss}`;

  const rindas = document.createElement("ul");
  rindas.className = "statusa-rindas";
  pasutijums.rindas.forEach((rinda) => {
    const elements = document.createElement("li");
    elements.textContent = `${rinda.nosaukums} — ${rinda.daudzums} × ${formatetNaudu(rinda.cena_centi)}`;
    rindas.append(elements);
  });

  const kopsumma = document.createElement("p");
  kopsumma.className = "statusa-kopsumma";
  kopsumma.textContent = `Kopā: ${formatetNaudu(pasutijums.kopsumma_centi)}`;
  statusaRezultats.append(kopsavilkums, rindas, kopsumma);
}

statusaForma.addEventListener("submit", async (notikums) => {
  notikums.preventDefault();
  statusaRezultats.replaceChildren();
  statusaRezultats.classList.remove("pazinojums-kluda");

  const id = pasutijumaNumurs.value;
  try {
    const { atbilde, dati } = await pieprasijums(`/api/pasutijumi/${encodeURIComponent(id)}`);
    if (atbilde.status === 404) {
      statusaRezultats.textContent = "Pasūtījums nav atrasts";
      return;
    }
    if (!atbilde.ok) {
      throw new Error(dati.kluda || "Neizdevās pārbaudīt pasūtījumu.");
    }
    raditPasutijumu(dati);
  } catch (kluda) {
    statusaRezultats.textContent = kluda.message;
    statusaRezultats.classList.add("pazinojums-kluda");
  }
});

ieladetEdienkarti();
