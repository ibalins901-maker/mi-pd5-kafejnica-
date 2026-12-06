-- Atlasām ēdiena nosaukumu, kategoriju un cenu centos.
SELECT
    nosaukums, -- Atgriež ēdiena nosaukumu.
    kategorija, -- Atgriež ēdiena kategoriju.
    cena_centi -- Atgriež ēdiena cenu centos.
FROM edieni -- Iegūst datus no ēdienu tabulas.
WHERE pieejams = 1 -- Iekļauj tikai pašlaik pieejamos ēdienus.
ORDER BY kategorija ASC, cena_centi ASC; -- Kārto pēc kategorijas un tad cenas augošā secībā.
