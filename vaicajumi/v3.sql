-- Atrodam trīs visvairāk pārdotos ēdienus pēc pārdoto vienību skaita.
SELECT
    edieni.nosaukums, -- Atgriež ēdiena nosaukumu.
    SUM(pasutijuma_rindas.daudzums) AS pardots -- Saskaita visās pasūtījuma rindās pārdoto daudzumu.
FROM edieni -- Iegūst ēdienu nosaukumus.
JOIN pasutijuma_rindas ON pasutijuma_rindas.ediena_id = edieni.id -- Pievieno katra ēdiena pasūtījuma rindas.
GROUP BY edieni.id, edieni.nosaukums -- Saskaita pārdoto daudzumu katram ēdienam.
ORDER BY pardots DESC, edieni.nosaukums ASC -- Kārto pēc pārdotā daudzuma dilstoši, bet vienāda daudzuma gadījumā pēc nosaukuma.
LIMIT 3; -- Atgriež tikai pirmos trīs ēdienus.
