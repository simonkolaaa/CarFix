import type { EuroClass, FuelType } from '../core/types';
import { EURO_STANDARDS_GUIDE } from './euroStandards';

export interface FuelPollutionProfile {
  fuel: FuelType;
  label: string;
  shortNote: string;
  /** Indici comparativi 0–100 (più basso = più pulito allo scarico) */
  noxScore: number;
  pmScore: number;
  coScore: number;
  co2Score: number;
  noxDetail: string;
  pmDetail: string;
  coDetail: string;
  co2Detail: string;
  antiPollutionDevices: string[];
  ztlSummary: string;
}

export interface FuelEuroSnapshot {
  euroId: EuroClass;
  fuel: FuelType;
  coIndex: number;
  noxIndex: number;
  pmIndex: number;
  coLimitLabel: string;
  noxLimitLabel: string;
  pmLimitLabel: string;
  technicalNote: string;
  ztlStatusNote: string;
  hardwareForFuel: string[];
}

export const GLOBAL_EURO_FUELS: FuelType[] = [
  'Benzina',
  'Diesel',
  'GPL/Metano',
  'Ibrido',
  'Elettrico',
];

export const FUEL_POLLUTION_PROFILES: Record<FuelType, FuelPollutionProfile> = {
  Benzina: {
    fuel: 'Benzina',
    label: 'Benzina',
    shortNote:
      'NOx e particolato storicamente molto più bassi del Diesel; dal 2018 (Euro 6d-TEMP) i motori a iniezione diretta montano il filtro GPF.',
    noxScore: 26,
    pmScore: 22,
    coScore: 44,
    co2Score: 76,
    noxDetail: '60 mg/km (Euro 5/6/7)',
    pmDetail: '4,5 mg/km + PN (GPF su GDI)',
    coDetail: '1.000 mg/km (Cat 3 vie)',
    co2Detail: '~125–165 g/km reali',
    antiPollutionDevices: [
      'Catalizzatore 3 vie',
      'Doppia Sonda Lambda',
      'GPF / OPF (iniezione diretta Euro 6d)',
      'Limiti polveri freni & pneumatici (Euro 7)',
    ],
    ztlSummary:
      'Molto più tutelata del Diesel nelle ZTL italiane: da Euro 3–4 in su circola liberamente quasi ovunque (Area B Milano vietata solo fino a Euro 2).',
  },
  Diesel: {
    fuel: 'Diesel',
    label: 'Diesel',
    shortNote:
      'CO₂ inferiore del 15–20% rispetto a un benzina equivalente in autostrada, ma storicamente gravato da NOx e particolato PM10 che hanno imposto EGR, DPF e AdBlue SCR.',
    noxScore: 72,
    pmScore: 68,
    coScore: 22,
    co2Score: 62,
    noxDetail: '500 → 80 mg/km (da Euro 3 a Euro 6d)',
    pmDetail: '50 → 4,5 mg/km (DPF obbligatorio da Euro 5)',
    coDetail: '500 mg/km (combustione magra)',
    co2Detail: '~105–145 g/km in extraurbano',
    antiPollutionDevices: [
      'Valvola EGR (alta/bassa pressione)',
      'DPF / FAP antiparticolato',
      'SCR + AdBlue (Euro 6)',
      'Sensore NOx & pressione differenziale',
    ],
    ztlSummary:
      'L’alimentazione più colpita dai blocchi urbani: Milano Area B blocca fino a Euro 5 Diesel nel 2026; Bacino Padano proroga Euro 5 al 1° ottobre 2027 (DL 167/2026) con stop in emergenza PM10.',
  },
  'GPL/Metano': {
    fuel: 'GPL/Metano',
    label: 'GPL / Metano',
    shortNote:
      'Combustione gassosa pulitissima: quasi zero particolato fine (PM), NOx bassissimi e riduzione CO₂ del 10–25% rispetto alla benzina pura.',
    noxScore: 18,
    pmScore: 8,
    coScore: 28,
    co2Score: 54,
    noxDetail: '< 45 mg/km reali',
    pmDetail: 'Quasi nullo (< 1 mg/km)',
    coDetail: 'Basso (catalizzatore 3 vie)',
    co2Detail: '-12% GPL / -23% Metano vs Benzina',
    antiPollutionDevices: [
      'Catalizzatore 3 vie',
      'Sonda Lambda dedicata',
      'Riduttore & Iniettori gas sequenziali',
      'Nessun DPF né AdBlue richiesto',
    ],
    ztlSummary:
      'Ampie esenzioni dai blocchi antismog PM10 in quasi tutte le regioni italiane (da Euro 1–3 in poi accesso libero anche in giornate emergenziali, salvo ZTL centro storico).',
  },
  Ibrido: {
    fuel: 'Ibrido',
    label: 'Ibrido (Full / Mild / PHEV)',
    shortNote:
      'Abbatte consumi, CO₂ e inquinanti nel traffico urbano grazie alla marcia elettrica alle basse velocità e alla frenata rigenerativa (meno polvere freni).',
    noxScore: 16,
    pmScore: 14,
    coScore: 20,
    co2Score: 38,
    noxDetail: '15–45 mg/km RDE su Full Hybrid',
    pmDetail: 'Ridotto (anche da freni grazie a rigenerazione)',
    coDetail: 'Molto basso in ciclo urbano',
    co2Detail: '~85–115 g/km (Full Hybrid)',
    antiPollutionDevices: [
      'Ciclo Atkinson / Miller',
      'Catalizzatore 3 vie + GPF (Euro 6d)',
      'Motore elettrico + Frenata rigenerativa',
      'Garanzia SoH batteria su PHEV (Euro 7)',
    ],
    ztlSummary:
      'Accesso libero in tutte le aree ambientali italiane (Area B, Fascia Verde, Bacino Padano); in molti Comuni sosta gratuita su strisce blu o agevolazioni bollo regionali.',
  },
  Elettrico: {
    fuel: 'Elettrico',
    label: 'Elettrico (100% BEV)',
    shortNote:
      'Zero emissioni allo scarico (CO, NOx, CO₂ = 0 g/km). Con Euro 7 anche le elettriche entrano per la prima volta nella norma per polveri freni, pneumatici e durata minima della batteria HV.',
    noxScore: 0,
    pmScore: 12,
    coScore: 0,
    co2Score: 0,
    noxDetail: '0 mg/km allo scarico',
    pmDetail: '0 allo scarico · Solo freni/pneumatici (Euro 7 ≤ 3 mg/km freni)',
    coDetail: '0 mg/km allo scarico',
    co2Detail: '0 g/km allo scarico',
    antiPollutionDevices: [
      'Zero scarico (niente Cat / EGR / DPF / AdBlue)',
      'Frenata rigenerativa (taglia polveri freni fino a -70%)',
      'Limiti Euro 7 su polveri freni (3 mg/km) & pneumatici',
      'Passaporto batteria Euro 7 (≥ 80% SoH a 5 anni / 72% a 8 anni)',
    ],
    ztlSummary:
      'Accesso libero in tutte le ZTL ambientali italiane (Area B e Area C Milano gratuite, Fascia Verde Roma libera) e nessun blocco PM10.',
  },
};

const DIESEL_LIMITS: Record<
  EuroClass,
  { co: string; nox: string; pm: string; coIdx: number; noxIdx: number; pmIdx: number; note: string; ztl: string }
> = {
  EURO_0: {
    co: 'Nessun limite UE',
    nox: 'Nessun limite UE',
    pm: 'Fumo visibile (no limite)',
    coIdx: 85,
    noxIdx: 100,
    pmIdx: 100,
    note: 'Diesel precamera meccanici senza catalizzatore né EGR: massima semplicità meccanica ma emissioni PM e NOx elevatissime.',
    ztl: 'Diesel Euro 0 banditi in quasi tutti i centri urbani italiani; circolano solo se storici certificati CRS ove consentito.',
  },
  EURO_1: {
    co: '2.720 mg/km',
    nox: '970 mg/km (HC+NOx)',
    pm: '140 mg/km',
    coIdx: 60,
    noxIdx: 90,
    pmIdx: 88,
    note: 'Primi limiti sul particolato diesel (140 mg/km) e introduzione dei primi catalizzatori ossidanti.',
    ztl: 'Diesel Euro 1 vietati permanentemente in Area B Milano, Fascia Verde Roma, Bacino Padano e grandi città.',
  },
  EURO_2: {
    co: '1.000 mg/km',
    nox: '700 mg/km (HC+NOx)',
    pm: '80 mg/km',
    coIdx: 42,
    noxIdx: 74,
    pmIdx: 68,
    note: 'Separazione limiti Diesel vs Benzina: arrivano EGR pneumatiche semplici e iniezione diretta (TDI/JTD) senza DPF.',
    ztl: 'Diesel Euro 2 banditi tutto l’anno in Area B, Fascia Verde Roma, Bacino Padano, Firenze, Genova e Napoli.',
  },
  EURO_3: {
    co: '640 mg/km',
    nox: '500 mg/km',
    pm: '50 mg/km',
    coIdx: 30,
    noxIdx: 62,
    pmIdx: 48,
    note: 'Limite NOx dedicato (500 mg/km, oltre 3× rispetto al Benzina Euro 3 da 150 mg/km). Niente DPF obbligatorio: era leggendaria per durata (1.9 TDI/JTD).',
    ztl: 'Diesel Euro 3 bloccati in Area B Milano, Fascia Verde Roma, Bacino Padano e Genova Area 1.',
  },
  EURO_4: {
    co: '500 mg/km',
    nox: '250 mg/km',
    pm: '25 mg/km',
    coIdx: 24,
    noxIdx: 44,
    pmIdx: 28,
    note: 'Dimezzati NOx (250 mg/km) e PM (25 mg/km): compaiono i primi DPF/FAP su molti modelli, ma il divario NOx rispetto al Benzina Euro 4 (80 mg/km) resta netto.',
    ztl: 'Diesel Euro 4 banditi in Area B Milano e nei comuni Fascia 1 del Bacino Padano (salvo MoVe-In/CRS); limitati a Roma, Firenze e Genova.',
  },
  EURO_5: {
    co: '500 mg/km',
    nox: '180 mg/km',
    pm: '4,5 mg/km + PN',
    coIdx: 20,
    noxIdx: 34,
    pmIdx: 8,
    note: 'Crollo dell’80% del particolato (4,5 mg/km): DPF obbligatorio per OGNI Diesel (e limite numerico PN su Euro 5b). NOx ancora 3× rispetto al Benzina Euro 5 (60 mg/km).',
    ztl: 'Quadro 2026: Area B Milano attiva sui Diesel Euro 5; nel Bacino Padano blocco strutturale prorogato al 1° ottobre 2027 (DL 167/2026) con stop temporanei in emergenza PM10.',
  },
  EURO_6: {
    co: '500 mg/km',
    nox: '80 mg/km (RDE 6d)',
    pm: '4,5 mg/km + PN',
    coIdx: 16,
    noxIdx: 14,
    pmIdx: 6,
    note: 'Taglio drastico NOx a 80 mg/km con sistemi SCR + AdBlue e verifiche su strada reale (RDE su 6d-TEMP/6d/6e).',
    ztl: 'Circolazione libera nel 2026 ovunque (attenzione alle future scadenze 2028–2030 in Area B Milano per i soli Euro 6a/b/c).',
  },
  EURO_7: {
    co: '500 mg/km',
    nox: '60 mg/km (parità Benzina)',
    pm: 'PN10 + freni/gomme',
    coIdx: 12,
    noxIdx: 10,
    pmIdx: 4,
    note: 'Storica parità NOx tra Diesel e Benzina (60 mg/km) con test a freddo più severi, conteggio particelle fino a 10 nm (PN10) e limiti su freni e pneumatici.',
    ztl: 'Massima tutela normativa e accesso ZTL garantito per oltre un decennio.',
  },
};

const BENZINA_LIMITS: Record<
  EuroClass,
  { co: string; nox: string; pm: string; coIdx: number; noxIdx: number; pmIdx: number; note: string; ztl: string }
> = {
  EURO_0: {
    co: 'Nessun limite UE',
    nox: 'Nessun limite UE',
    pm: 'Non regolamentato',
    coIdx: 100,
    noxIdx: 85,
    pmIdx: 30,
    note: 'Benzina senza catalizzatore (carburatore o prima iniezione): emissioni di CO e idrocarburi incombusti molto elevate.',
    ztl: 'Bandita nella quasi totalità delle ZTL ambientali italiane (salvo veicolo storico CRS).',
  },
  EURO_1: {
    co: '2.720 mg/km',
    nox: '970 mg/km (HC+NOx)',
    pm: 'Non regolamentato',
    coIdx: 62,
    noxIdx: 58,
    pmIdx: 22,
    note: 'Obbligo di catalizzatore a 3 vie, benzina verde senza piombo e sonda Lambda: taglio netto di CO e idrocarburi.',
    ztl: 'Bandita in Area B Milano, Fascia Verde Roma, Bacino Padano, Firenze e Genova.',
  },
  EURO_2: {
    co: '2.200 mg/km',
    nox: '500 mg/km (HC+NOx)',
    pm: 'Non regolamentato',
    coIdx: 48,
    noxIdx: 38,
    pmIdx: 16,
    note: 'Affinamento del catalizzatore a 3 vie e gestione elettronica iniezione multipoint: ottima affidabilità.',
    ztl: 'Bandita in Area B Milano e Fascia Verde Roma; limitata in inverno / emergenza PM10 nel Bacino Padano.',
  },
  EURO_3: {
    co: '2.300 mg/km',
    nox: '150 mg/km',
    pm: 'Non regolamentato',
    coIdx: 36,
    noxIdx: 22,
    pmIdx: 12,
    note: 'Arrivano presa OBD-II e doppia sonda Lambda. Gli NOx scendono già a 150 mg/km (oltre 3× meno del Diesel Euro 3).',
    ztl: 'Libera nel Bacino Padano nel 2026; attenzione solo ad Area C Milano e domeniche ecologiche a Roma.',
  },
  EURO_4: {
    co: '1.000 mg/km',
    nox: '80 mg/km',
    pm: 'Non regolamentato',
    coIdx: 24,
    noxIdx: 14,
    pmIdx: 10,
    note: 'NOx dimezzati a 80 mg/km senza bisogno di DPF né AdBlue: tra le generazioni benzina più semplici e affidabili di sempre.',
    ztl: 'Circolazione libera nel 2026 in Area B Milano, Bacino Padano, Roma Fascia Verde e resto d’Italia.',
  },
  EURO_5: {
    co: '1.000 mg/km',
    nox: '60 mg/km',
    pm: '4,5 mg/km (solo GDI)',
    coIdx: 20,
    noxIdx: 10,
    pmIdx: 8,
    note: 'NOx a 60 mg/km e primo limite particolato sui benzina a iniezione diretta (GDI). Nessun blocco urbano strutturale nel 2026.',
    ztl: 'Circolazione libera ovunque nel 2026 (vantaggio enorme rispetto ai Diesel Euro 5).',
  },
  EURO_6: {
    co: '1.000 mg/km',
    nox: '60 mg/km',
    pm: '4,5 mg/km + GPF (GDI)',
    coIdx: 16,
    noxIdx: 9,
    pmIdx: 5,
    note: 'I motori benzina a iniezione diretta adottano il filtro antiparticolato GPF/OPF (molto più semplice del DPF diesel grazie alle temperature di scarico più alte).',
    ztl: 'Via libera in tutte le aree ambientali italiane per tutto il decennio.',
  },
  EURO_7: {
    co: '1.000 mg/km',
    nox: '60 mg/km',
    pm: 'PN10 + freni/gomme',
    coIdx: 12,
    noxIdx: 8,
    pmIdx: 4,
    note: 'Catalizzatori riscaldati per abbattere le emissioni a freddo, conteggio PN10 e limiti sulle polveri di freni e pneumatici.',
    ztl: 'Accesso massimo garantito ovunque in Europa.',
  },
};

export function getEuroStandardForFuel(euroId: EuroClass, fuel: FuelType): FuelEuroSnapshot {
  const base = EURO_STANDARDS_GUIDE.find((e) => e.id === euroId) ?? EURO_STANDARDS_GUIDE[0];

  if (fuel === 'Diesel') {
    const d = DIESEL_LIMITS[euroId];
    return {
      euroId,
      fuel,
      coIndex: d.coIdx,
      noxIndex: d.noxIdx,
      pmIndex: d.pmIdx,
      coLimitLabel: d.co,
      noxLimitLabel: d.nox,
      pmLimitLabel: d.pm,
      technicalNote: d.note,
      ztlStatusNote: d.ztl,
      hardwareForFuel:
        euroId === 'EURO_6'
          ? ['DPF / FAP', 'SCR + AdBlue', 'EGR alta/bassa pressione', 'Sensore NOx']
          : euroId === 'EURO_5'
            ? ['DPF obbligatorio', 'EGR raffreddata', 'Common Rail alta pressione']
            : base.hardwareIntroduced,
    };
  }

  if (fuel === 'Benzina') {
    const b = BENZINA_LIMITS[euroId];
    return {
      euroId,
      fuel,
      coIndex: b.coIdx,
      noxIndex: b.noxIdx,
      pmIndex: b.pmIdx,
      coLimitLabel: b.co,
      noxLimitLabel: b.nox,
      pmLimitLabel: b.pm,
      technicalNote: b.note,
      ztlStatusNote: b.ztl,
      hardwareForFuel:
        euroId === 'EURO_6'
          ? ['Catalizzatore 3 vie', 'Doppia Sonda Lambda', 'GPF / OPF su GDI']
          : euroId === 'EURO_4' || euroId === 'EURO_5'
            ? ['Catalizzatore 3 vie', 'OBD-II & Doppia Lambda', 'Nessun DPF / AdBlue']
            : base.hardwareIntroduced,
    };
  }

  if (fuel === 'GPL/Metano') {
    const b = BENZINA_LIMITS[euroId];
    return {
      euroId,
      fuel,
      coIndex: Math.max(8, Math.round(b.coIdx * 0.72)),
      noxIndex: Math.max(6, Math.round(b.noxIdx * 0.78)),
      pmIndex: Math.max(2, Math.round(b.pmIdx * 0.35)),
      coLimitLabel: `${b.co} (-25% reale a gas)`,
      noxLimitLabel: `${b.nox} (bassi NOx)`,
      pmLimitLabel: 'Quasi nullo (< 1 mg/km)',
      technicalNote:
        euroId === 'EURO_0'
          ? 'Conversione aftermarket storica: riduce il particolato rispetto alla benzina ma resta priva di catalizzatore.'
          : 'La combustione gassosa abbatte quasi a zero il particolato fine e riduce CO₂ fino al 23% (Metano) senza richiedere DPF né AdBlue.',
      ztlStatusNote:
        euroId === 'EURO_0'
          ? 'Euro 0 GPL/Metano soggetta a verifiche o restrizioni in Area B/Fascia Verde (salvo storico CRS).'
          : 'Da Euro 1–3 in su i veicoli GPL/Metano godono di ampie esenzioni dai blocchi PM10 e circolano liberamente in quasi tutta Italia nel 2026.',
      hardwareForFuel: ['Catalizzatore 3 vie', 'Iniezione gas sequenziale', 'Zero DPF / AdBlue'],
    };
  }

  if (fuel === 'Ibrido') {
    const b = BENZINA_LIMITS[euroId];
    return {
      euroId,
      fuel,
      coIndex: Math.max(6, Math.round(b.coIdx * 0.6)),
      noxIndex: Math.max(5, Math.round(b.noxIdx * 0.65)),
      pmIndex: Math.max(3, Math.round(b.pmIdx * 0.65)),
      coLimitLabel: `${b.co} (ciclo Atkinson/EV)`,
      noxLimitLabel: euroId === 'EURO_6' || euroId === 'EURO_7' ? '15–45 mg/km reali RDE' : b.nox,
      pmLimitLabel: euroId === 'EURO_7' ? 'PN10 + freni rigenerativi' : 'Molto basso (GPF su GDI)',
      technicalNote:
        euroId === 'EURO_7'
          ? 'Con Euro 7 le Plug-in Hybrid (PHEV) ricevono i nuovi requisiti minimi di durata batteria (80% a 5 anni / 72% a 8 anni) e limiti su freni e pneumatici.'
          : 'L’abbinamento motore termico (Atkinson/Miller) + unità elettrica taglia drasticamente emissioni a freddo, consumi urbani e usura dei freni.',
      ztlStatusNote:
        'Le auto Ibride Euro 5/6/7 circolano liberamente in tutte le zone ambientali italiane nel 2026 (Area B, Fascia Verde, Bacino Padano).',
      hardwareForFuel: [
        'Motore elettrico + Inverter',
        'Frenata rigenerativa',
        'Catalizzatore 3 vie / GPF',
        ...(euroId === 'EURO_7' ? ['Garanzia SoH batteria PHEV'] : []),
      ],
    };
  }

  // Elettrico (100% BEV)
  return {
    euroId,
    fuel,
    coIndex: 0,
    noxIndex: 0,
    pmIndex: euroId === 'EURO_7' ? 8 : 0,
    coLimitLabel: '0 mg/km (zero scarico)',
    noxLimitLabel: '0 mg/km (zero scarico)',
    pmLimitLabel:
      euroId === 'EURO_7'
        ? '0 scarico · ≤ 3 mg/km freni (Euro 7)'
        : '0 mg/km allo scarico',
    technicalNote:
      euroId === 'EURO_7'
        ? 'Euro 7 è la prima norma UE che include direttamente le auto 100% elettriche: introduce limiti sulle polveri di freni (3 mg/km, più severo rispetto ai 7 mg/km dei termici) e pneumatici, più la garanzia obbligatoria SoH batteria (80% a 5 anni/100k km, 72% a 8 anni/160k km).'
        : 'Zero emissioni allo scarico (CO, NOx e PM = 0). Le norme Euro 0–6 riguardavano esclusivamente i gas di scarico; le EV rientrano per la prima volta in Euro 7 per freni, pneumatici e durata batteria.',
    ztlStatusNote:
      'Accesso libero e gratuito nel 2026 in tutte le aree ambientali italiane (Area B e Area C Milano, Fascia Verde Roma, Bacino Padano).',
    hardwareForFuel:
      euroId === 'EURO_7'
        ? [
            'Zero impianto di scarico',
            'Frenata rigenerativa (≤ 3 mg/km PM freni)',
            'Passaporto batteria & SoH Euro 7 (80% / 72%)',
          ]
        : ['Zero impianto di scarico', 'Motore sincrono PMSM + Inverter', 'Frenata rigenerativa'],
  };
}
