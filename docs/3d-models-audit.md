# Audit Modelli 3D per `chassisId` — CarFix

Tutte le 135 configurazioni del catalogo sono raggruppate per **`chassisId` di carrozzeria/generazione** in [chassisModels.ts](../src/data/chassisModels.ts), così tutte le motorizzazioni della stessa generazione condividono un singolo asset coerente.

## Ordine di priorità
1. **`glb`**: modello locale Draco `.glb` in `public/models/` (caricamento immediato, zero terze parti).
2. **`sketchfab`**: singolo UID Sketchfab verificato e integro (dietro Consent Gate GDPR preventivo; eliminate tutte le varianti secondarie incomplete).
3. **`foto-fallback`**: Fallback Studio Foto HD fedele alla generazione con scheda telemetria e pulsante diretto **Apri Motore 3D nel Simulator**.

## UID rimossi e messi in quarantena (`QUARANTINED_SKETCHFAB_UIDS`)
- `95c8444ef4124a59b1b24cad4770b77a` — Golf IV verde con cofano/paraurti volanti (rimosso; `vw-golf-mk4` usa solo `57fa4f06ba3e4eb09572796a4d76f546`).
- `94fda1946f0d4d8ab59a9df451d9f547` — Golf 5 grigia con paraurti sparsi sul pavimento (rimosso; `vw-golf-mk5` usa solo `4389c32f54964b5ab01aa8462419b6c1`).
- `8171332b39be45e896a7fdf3c3e66354` — Golf IV R32 associata erroneamente alla Golf V (rimosso).
- `478cbb5ec81848f7b702768c8e6fe1a6` — Fiat Panda 141 associata erroneamente alla Panda 319 (rimosso; `fiat-panda-319` usa `foto-fallback`).

## Riepilogo (111 `chassisId` unici)
- **glb**: 1
- **sketchfab**: 108
- **foto-fallback**: 2

| `chassisId` | Generazione / Carrozzeria | Config. | Stato | Sorgente / UID | Note |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `ferrari-458` | Ferrari 458 Italia (GLB Locale) | 1 | **glb** | `./models/ferrari.glb` | Modello Draco GLB locale (caricamento immediato senza terze parti) |
| `fiat-panda-319` | Fiat Panda III (319 · 2012–2024) | 2 | **foto-fallback** | Studio Foto HD | Rimosso UID Panda 141 (errato); in attesa di GLB/Sketchfab integro Panda 319 |
| `renault-clio-3` | Renault Clio III (2005–2012) | 1 | **foto-fallback** | Studio Foto HD | Separata da Clio V per evitare mismatch di generazione; Studio Foto HD attivo |
| `vw-golf-mk4` | Volkswagen Golf IV (1J) | 3 | **sketchfab** | `57fa4f06ba3e4eb09572796a4d76f546` | Rimosso UID verde smontato; unico modello Mk4 integro condiviso da TDI/GTI/R32 |
| `vw-golf-mk5` | Volkswagen Golf V (1K) | 4 | **sketchfab** | `4389c32f54964b5ab01aa8462419b6c1` | Rimossi UID Golf 5 smontata e Golf IV errata; unico modello Mk5 integro |
| `vw-golf-mk6` | Volkswagen Golf VI (5K) | 4 | **sketchfab** | `46d9c43124b94f6293920944bef5b563` | Modello Mk6 integro condiviso da 1.6 TDI / GTD / 1.4 TSI / GTI |
| `vw-golf-mk7` | Volkswagen Golf VII / 7.5 (MQB) | 7 | **sketchfab** | `364f56c79e9a4bfbb0bfa981b9abb6a3` | Modello Mk7 integro condiviso da tutta la generazione Golf 7/7.5 |
| `vw-golf-mk8` | Volkswagen Golf VIII (CD) | 3 | **sketchfab** | `e87d7c0f8937481db236529beb5ecab7` | Modello Mk8 integro condiviso da TDI / GTI / GTE |
| `vw-id3-e11` | Volkswagen ID.3 | 1 | **sketchfab** | `869fe1b400104f45b9a51df73222b7c4` | Modello verificato MEB |
| `vw-polo-aw` | Volkswagen Polo (AW) | 1 | **sketchfab** | `d57694d382bc49d5b53ff470ce001219` | Modello verificato |
| `vw-scirocco-137` | Volkswagen Scirocco III | 1 | **sketchfab** | `65a3bacfe328426baaff2843c1884bf1` | Modello verificato |
| `vw-passat-b8` | Volkswagen Passat B8 | 1 | **sketchfab** | `c839fbd24faa4477b9fb7b3fc6f68fa4` | Modello verificato |
| `vw-tiguan-ad1` | Volkswagen Tiguan | 1 | **sketchfab** | `c8780d08e8dc4050a1287fa99c31824c` | Modello verificato |
| `audi-a3-8l` | Audi A3 / S3 (8L) | 1 | **sketchfab** | `92ad1307f3d045d181ee9d9d940d2814` | Modello verificato |
| `audi-a3-8p` | Audi A3 (8P) | 1 | **sketchfab** | `070e6a27527a433baae83f55a40df536` | Modello verificato |
| `audi-a3-8v` | Audi A3 / S3 (8V) | 1 | **sketchfab** | `4658de67e4444184b6e5d29facc09038` | Modello verificato |
| `audi-rs3-8v` | Audi RS3 Sportback (8V) | 1 | **sketchfab** | `20fdc17a5b2f4afab096337b5822c170` | Modello verificato |
| `audi-a4-b8` | Audi A4 (B8) | 1 | **sketchfab** | `101fe36c91244631b2ce6c012520e85e` | Modello verificato |
| `audi-a6-c7` | Audi A6 | 1 | **sketchfab** | `04925f2cea0c4090a58d13d88e3f16d9` | Modello verificato |
| `audi-q5-fy` | Audi Q5 | 1 | **sketchfab** | `60fea790b21c48bcb379be2a6d2c1f81` | Modello verificato |
| `audi-tt-8s` | Audi TT RS (8S) | 1 | **sketchfab** | `d00ae4bc719249bb9bd1e2fc06853bec` | Modello verificato |
| `audi-r8-4s` | Audi R8 V10 | 1 | **sketchfab** | `e17e438f076f4427a58d93aa779edaed` | Modello verificato |
| `seat-leon-5f` | SEAT León | 2 | **sketchfab** | `1701d78b9b1f4f598d8238fc26fb5cd3` | Condiviso tra motorizzazioni SEAT León |
| `seat-ibiza-kj` | SEAT Ibiza (KJ) | 1 | **sketchfab** | `fec8626c9f0847fa900edfec200d82f9` | Modello verificato |
| `cupra-formentor-km` | CUPRA Formentor (KM) | 2 | **sketchfab** | `c3c7c51cf51a4d0ba9701c729721558d` | Condiviso tra VZ e e-Hybrid |
| `cupra-leon-kl` | CUPRA León (KL) | 1 | **sketchfab** | `09447fae3d254d6c91ec32ef6bc0d3b9` | Modello verificato |
| `skoda-octavia-5e` | Škoda Octavia | 2 | **sketchfab** | `892e152237fa4e8bbeb6afb20169f0c2` | Condiviso tra RS TDI e G-TEC |
| `skoda-fabia-nj` | Škoda Fabia | 1 | **sketchfab** | `faf858b3ae324e398c15db62bfe015d5` | Modello verificato |
| `porsche-911-992` | Porsche 911 (992) | 1 | **sketchfab** | `d01b254483794de3819786d93e0e1ebf` | Modello verificato ad alta fedeltà |
| `porsche-taycan-j1` | Porsche Taycan | 1 | **sketchfab** | `58eabf784de44202b7b73abf9da78549` | Modello verificato |
| `porsche-cayenne-9y0` | Porsche Cayenne Turbo GT | 1 | **sketchfab** | `74fbea5a4dfc4197839fdd2bf654369a` | Modello verificato |
| `lambo-huracan-724` | Lamborghini Huracán EVO | 1 | **sketchfab** | `f4004ef10bd44845b3cece359e6a6b2e` | Modello verificato |
| `lambo-urus-636` | Lamborghini Urus SE | 1 | **sketchfab** | `cc113385b7e34481af5e50a2fb8b6b2e` | Modello verificato |
| `lambo-aventador-834` | Lamborghini Aventador SVJ | 1 | **sketchfab** | `e328d9f5dcfd48bdbe8c73324b52ece3` | Modello verificato |
| `bentley-continental-gt3` | Bentley Continental GT | 1 | **sketchfab** | `229a4a6d8b7849fea2cf4f23510f9538` | Modello verificato |
| `bugatti-chiron` | Bugatti Chiron Sport | 1 | **sketchfab** | `04c5e3cad9bb49509fa44f16dbee24d8` | Modello verificato |
| `fiat-grande-punto-199` | Fiat Grande Punto (199) | 2 | **sketchfab** | `c5c266b8d4ff4912898e189352af314f` | Condiviso tra 1.3 MultiJet e 1.4 T-Jet |
| `fiat-500-312` | Fiat 500 (312) | 1 | **sketchfab** | `f412bdec4b494692b9d5d9c03f4178ad` | Modello verificato |
| `fiat-500e-332` | Fiat 500e (332) | 1 | **sketchfab** | `3db18adf07a14765a73ef286393ffbea` | Modello verificato |
| `fiat-tipo-356` | Fiat Tipo (356) | 1 | **sketchfab** | `f591ec941c2f471c92a7dbe9a3c0c2bd` | Modello verificato |
| `abarth-595-312` | Abarth 595 Competizione | 1 | **sketchfab** | `4fb5ffae29e04abe946e0f365555fe3a` | Modello verificato |
| `alfa-147-937` | Alfa Romeo 147 (937) | 1 | **sketchfab** | `65d6e3b831274a46b26e821477b0147d` | Modello verificato |
| `alfa-159-939` | Alfa Romeo 159 (939) | 1 | **sketchfab** | `800b9a3e2f114bf69e10d335e7d53f86` | Modello verificato |
| `alfa-giulietta-940` | Alfa Romeo Giulietta (940) | 1 | **sketchfab** | `1593b00458b14ae4a838f392a66d209d` | Modello verificato |
| `alfa-giulia-952` | Alfa Romeo Giulia (952) | 2 | **sketchfab** | `373b333a938e49c7ba596919817e844c` | Condiviso tra Giulia 2.0T/2.2 JTDm e Quadrifoglio |
| `alfa-mito-955` | Alfa Romeo MiTo (955) | 1 | **sketchfab** | `3d3dc53289eb46d1b57e6c8741e09c0c` | Modello verificato |
| `alfa-stelvio-949` | Alfa Romeo Stelvio (949) | 1 | **sketchfab** | `df99564e71fb449d99f69c0bbf791bf6` | Modello verificato |
| `alfa-4c-960` | Alfa Romeo 4C (960) | 1 | **sketchfab** | `0b21093485e242358f40c2d060a488bb` | Modello verificato |
| `lancia-ypsilon-846` | Lancia Ypsilon (846) | 1 | **sketchfab** | `0bbc8e038f644f7089150cd3f6a1a927` | Modello verificato |
| `lancia-delta-831` | Lancia Delta HF Integrale (831) | 1 | **sketchfab** | `85614131e0dc4613a948472aaa935fc7` | Modello verificato |
| `maserati-ghibli-m157` | Maserati Ghibli (M157) | 1 | **sketchfab** | `ce8a31151aa54518a804076a2e7071c9` | Modello verificato |
| `peugeot-208-p21` | Peugeot 208 / e-208 (P21) | 2 | **sketchfab** | `3d4a1578573645de9a2915e93b7edcf7` | Condiviso tra 1.2 PureTech ed e-208 |
| `peugeot-308-p5` | Peugeot 308 (P5) | 1 | **sketchfab** | `0d9c9c265bec42678bfc269c1a8cebc3` | Modello verificato |
| `peugeot-3008-p84` | Peugeot 3008 | 1 | **sketchfab** | `4f7c7318a29d4e16a6047c2d58bba28d` | Modello verificato |
| `citroen-c3-sx` | Citroën C3 | 1 | **sketchfab** | `0761dead5baf4775ac929ec0bf4c8708` | Modello verificato |
| `citroen-c4-b7` | Citroën C4 | 1 | **sketchfab** | `97d128fb4b2a4558a02d65af542486dc` | Modello verificato |
| `ds-4-d41` | DS 4 (D41) | 1 | **sketchfab** | `9afce38125f24e05b8080337cce8bfac` | Modello verificato |
| `opel-corsa-f` | Opel Corsa F | 1 | **sketchfab** | `097c96ea47014f4bbcd56c8935a6f6a1` | Modello verificato |
| `vauxhall-astra-l` | Vauxhall / Opel Astra L | 1 | **sketchfab** | `f3eed38d0b2143889cbc465769e146cc` | Modello verificato |
| `jeep-renegade-bu` | Jeep Renegade (BU) | 1 | **sketchfab** | `192f7e81dce84c6780434f692a0f96c5` | Modello verificato |
| `jeep-wrangler-jl` | Jeep Wrangler (JL) | 1 | **sketchfab** | `aae5b65c544d40a4b8eaf95d907e67cd` | Modello verificato |
| `dodge-challenger-la` | Dodge Challenger SRT | 1 | **sketchfab** | `dffef27adb89412581cc61201b42b341` | Modello verificato |
| `dodge-charger-ld` | Dodge Charger SRT | 1 | **sketchfab** | `c6d52512e32d42abb89466ced4d56c1d` | Modello verificato |
| `chrysler-300c-lx` | Chrysler 300C SRT | 1 | **sketchfab** | `deac34a345cd47299e0741d335abf549` | Modello verificato |
| `ram-1500-dt` | RAM 1500 TRX | 1 | **sketchfab** | `372fbf37230c46eca1997841bfaf0758` | Modello verificato |
| `bmw-3-e46` | BMW Serie 3 (E46) | 1 | **sketchfab** | `478330312c3d46fd94999c3133ce0366` | Modello verificato |
| `bmw-3-e90` | BMW Serie 3 (E90) | 2 | **sketchfab** | `28f0bc2f0083417a8e521150529034d6` | Condiviso tra 330d M57 e 320d N47 |
| `bmw-3-f30` | BMW Serie 3 (F30) | 1 | **sketchfab** | `3b8c8703b97f4abe9ec9ca1d11cb346f` | Modello verificato |
| `bmw-3-g20` | BMW Serie 3 (G20) | 1 | **sketchfab** | `87c972d41e9e4717b2d2db206bf315ae` | Modello verificato |
| `bmw-1-e82` | BMW Serie 1 Coupé (E82) | 1 | **sketchfab** | `f474a256fd7b4b6ea60b1fdcdd8a933d` | Modello verificato |
| `bmw-m2-g87` | BMW M2 (G87) | 1 | **sketchfab** | `4bb3ebbb88b04ab6bbb1b95f2aa1c176` | Modello verificato |
| `bmw-m4-f82` | BMW M4 (F82) | 1 | **sketchfab** | `a5687befab084efdba9a5c99a9a8ad4c` | Modello verificato |
| `bmw-x5-g05` | BMW X5 (G05) | 1 | **sketchfab** | `b453ba441ff04f9290955d09c3d46b9f` | Modello verificato |
| `merc-e-w210` | Mercedes-Benz Classe E (W210) | 1 | **sketchfab** | `5ddd3b440cf0496782948d765b8ef0c4` | Modello verificato |
| `merc-a-w177` | Mercedes-AMG A45 S (W177) | 1 | **sketchfab** | `9482f251f9c34a6e91d7777db5934cfc` | Modello verificato |
| `merc-c-w205` | Mercedes-AMG C63 S (W205) | 1 | **sketchfab** | `07f1e84892384aa08891b1f4cf266dd0` | Modello verificato |
| `merc-g-w463` | Mercedes-Benz Classe G (W463) | 1 | **sketchfab** | `1a2a52b16cad4e618af347461817895c` | Modello verificato |
| `mini-cooper-f56` | MINI Cooper S (F56) | 1 | **sketchfab** | `b262744901a04cda823f17289d1a4847` | Modello verificato |
| `renault-clio-5` | Renault Clio V | 1 | **sketchfab** | `5e7b0362f3ba4fbdae102825283f9688` | Modello verificato Clio V |
| `renault-megane-3-rs` | Renault Mégane III RS | 1 | **sketchfab** | `9b354d3413c64215a3c576cc6ffb3ca3` | Modello verificato |
| `dacia-sandero-3` | Dacia Sandero III | 1 | **sketchfab** | `561fadf60efa4d45902eeee9e90ba268` | Modello verificato |
| `dacia-duster-2` | Dacia Duster II | 1 | **sketchfab** | `30bc2e09de66426bb67be72c95fa2476` | Modello verificato |
| `volvo-v60-spa` | Volvo V60 | 1 | **sketchfab** | `504ce39150fe49c7979f702d5f0f8580` | Modello verificato |
| `ferrari-488` | Ferrari 488 Pista | 1 | **sketchfab** | `16c28f5b3ed24991ac3d1208f4a8bc1f` | Modello verificato |
| `jaguar-xe-x760` | Jaguar XE (X760) | 1 | **sketchfab** | `9242afa6a7ae4800833e18b1249fa3f9` | Modello verificato |
| `landrover-defender-l663` | Land Rover Defender (L663) | 1 | **sketchfab** | `acd4ccac7181427895d66f6e668b4ef7` | Modello verificato |
| `ford-mustang-s550` | Ford Mustang GT (S550) | 1 | **sketchfab** | `0eaa7a16796540f29461ddae05ecdeb3` | Modello verificato |
| `ford-fiesta-mk7` | Ford Fiesta | 1 | **sketchfab** | `1baa5c512e3c4ac3af4131fce9557ebe` | Modello verificato |
| `ford-focus-mk3-rs` | Ford Focus RS Mk3 | 1 | **sketchfab** | `27e25fcead154e62a1dd8e92ccedb691` | Modello verificato |
| `chevy-camaro-gen5` | Chevrolet Camaro SS | 1 | **sketchfab** | `37ecedd9b5284cbfae74956eea2ad3fd` | Modello verificato |
| `chevy-corvette-c7` | Chevrolet Corvette Stingray (C7) | 1 | **sketchfab** | `64cc449e7bb54a36bf0433812038670a` | Modello verificato |
| `cadillac-ct5v` | Cadillac CT5-V Blackwing | 1 | **sketchfab** | `49e07283510b4621b91bf1c52469658b` | Modello verificato |
| `tesla-model-3` | Tesla Model 3 | 1 | **sketchfab** | `3a602469d7874d1397efa67182198705` | Modello verificato |
| `tesla-model-y` | Tesla Model Y | 1 | **sketchfab** | `e0f703b823e74746b40634d1876f6a13` | Modello verificato |
| `tesla-model-s` | Tesla Model S Plaid | 1 | **sketchfab** | `1360e3cf7323487eaba8ce94279229b6` | Modello verificato |
| `honda-civic-type-r` | Honda Civic Type R | 1 | **sketchfab** | `959eced6b43549638fec212245646f1c` | Modello verificato |
| `honda-s2000-ap1` | Honda S2000 | 1 | **sketchfab** | `1daea6b886c34945bbb54c74dd6ef362` | Modello verificato |
| `honda-nsx-na1` | Honda NSX (NA1) | 1 | **sketchfab** | `1cc15628a00a4739a6b6c01128927c8d` | Modello verificato |
| `toyota-supra-a80` | Toyota Supra (A80) | 1 | **sketchfab** | `dd897d7823784bc5893c183c1328e8cb` | Modello verificato ad alta fedeltà |
| `toyota-gr-yaris-xp210` | Toyota GR Yaris | 1 | **sketchfab** | `1c2ce5ff548f4ab49d72183d1e0f2afe` | Modello verificato |
| `toyota-corolla-e210` | Toyota Corolla Hybrid | 1 | **sketchfab** | `6fa01cd3bb2344578f0160ced12e9af2` | Modello verificato |
| `mazda-mx5-nd` | Mazda MX-5 (ND) | 1 | **sketchfab** | `5fb3081e227240b6a98791b8edcc41ba` | Modello verificato |
| `mazda-rx7-fd3s` | Mazda RX-7 (FD3S) | 1 | **sketchfab** | `45cb02e634ed477a9a04bb19813443f2` | Modello verificato |
| `mazda-3-bp` | Mazda3 (BP) | 1 | **sketchfab** | `a72de3f3c1604409a7e6fc6be9854c9d` | Modello verificato |
| `subaru-impreza-gd` | Subaru Impreza WRX STI | 1 | **sketchfab** | `08296bc950364621b6174a3078bb19e0` | Modello verificato |
| `subaru-brz-zc6` | Subaru BRZ | 1 | **sketchfab** | `8fecd93279644ada9111c5bfa2226327` | Modello verificato |
| `nissan-skyline-r34` | Nissan Skyline GT-R (R34) | 1 | **sketchfab** | `ff8fb2251dfa4bb9979e7022c5a6666c` | Modello verificato |
| `nissan-370z-z34` | Nissan 370Z (Z34) | 1 | **sketchfab** | `c0b36c1dc2b345418c3c190c5be7a359` | Modello verificato |
| `mitsubishi-evo-9` | Mitsubishi Lancer Evolution IX | 1 | **sketchfab** | `c8cba408321440c7aeec40f2288334f0` | Modello verificato |
| `suzuki-swift-zc33s` | Suzuki Swift Sport (ZC33S) | 1 | **sketchfab** | `218c3c0c6afd4d0eb343bd50d8868fd0` | Modello verificato |
| `lexus-is-xe30` | Lexus IS 300h (XE30) | 1 | **sketchfab** | `281a547f226543d680e4f27ae0304278` | Modello verificato |
