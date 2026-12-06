-- Aprēķinām katra pasūtījuma kopējo summu centos.
SELECT
    pasutijumi.id, -- Atgriež pasūtījuma numuru.
    pasutijumi.klients, -- Atgriež klienta vārdu.
    COALESCE(SUM(pasutijuma_rindas.daudzums * pasutijuma_rindas.cena_centi), 0) AS kopsumma_centi -- Saskaita rindu summas un pasūtījumam bez rindām atgriež nulles summu.
FROM pasutijumi -- Iekļauj visus pasūtījumus.
LEFT JOIN pasutijuma_rindas ON pasutijuma_rindas.pasutijuma_id = pasutijumi.id -- Pievieno pasūtījuma rindas, saglabājot arī pasūtījumus bez rindām.
GROUP BY pasutijumi.id, pasutijumi.klients -- Apvieno rindas katram pasūtījumam.
ORDER BY pasutijumi.id ASC; -- Kārto pasūtījumus pēc numura augošā secībā.
