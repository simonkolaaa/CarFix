import type { EngineWiki, FuelType, VehicleModel } from '../core/types';

export type PowertrainLayout = 'benzina' | 'diesel' | 'ibrido' | 'elettrico';
export type DiagnosticPowertrainClass =
  | 'diesel_turbo'
  | 'benzina_turbo'
  | 'benzina_aspirato'
  | 'ibrido_elettrico';

export function getPowertrainLayoutFromFuel(fuel: FuelType): PowertrainLayout {
  if (fuel === 'Diesel') return 'diesel';
  if (fuel === 'Ibrido') return 'ibrido';
  if (fuel === 'Elettrico') return 'elettrico';
  return 'benzina';
}

export function detectDiagnosticPowertrainClass(
  vehicle: VehicleModel,
  engine?: EngineWiki,
): DiagnosticPowertrainClass {
  if (vehicle.aspiration === 'ev' || vehicle.engineLayout === 'EV') return 'ibrido_elettrico';
  const fuel = engine?.fuelType ?? 'Benzina';
  if (fuel === 'Elettrico' || fuel === 'Ibrido') return 'ibrido_elettrico';
  if (fuel === 'Diesel') return 'diesel_turbo';
  if (vehicle.aspiration === 'aspirato') return 'benzina_aspirato';
  return 'benzina_turbo';
}

export type EnginePartId =
  | 'block'
  | 'timing'
  | 'turbo'
  | 'intake_maf'
  | 'intercooler'
  | 'coils'
  | 'egr_downpipe'
  | 'battery';

export interface EnginePartSpec {
  id: EnginePartId;
  name: string;
  shortLabel: string;
  system: string;
  description: string;
  healthyVoltage: string;
  healthyOhms: string;
  faultDtc: string;
  faultTitle: string;
  faultVoltage: string;
  faultOhms: string;
  oemRepairAction: string;
  upgradeName: string;
  upgradeSummary: string;
  hpDelta: number;
  nmDelta: number;
  boostDeltaBar: number;
  iatDeltaC: number;
}

export interface SimulatorScenario {
  id: string;
  badge: string;
  title: string;
  vehicleName: string;
  powertrain: PowertrainLayout;
  baseHp: number;
  baseNm: number;
  dtcCode?: string;
  customerComplaint: string;
  hint: string;
  initialFaults: Partial<Record<EnginePartId, boolean>>;
  isWikiDedicated?: boolean;
}

export const ENGINE_PARTS_SPECS: Record<EnginePartId, EnginePartSpec> = {
  block: {
    id: 'block',
    name: 'Monoblocco & Testata',
    shortLabel: 'Monoblocco',
    system: 'Meccanica Base',
    description:
      'Basamento motore con cilindri, albero motore, coppa olio e testata valvole.',
    healthyVoltage: '14.2 V (massa motore OK)',
    healthyOhms: '0.2 Ω (continuità massa)',
    faultDtc: 'P0300',
    faultTitle: 'Perdita compressione / Anomalia meccanica base',
    faultVoltage: '12.4 V',
    faultOhms: '0.4 Ω',
    oemRepairAction: 'Controllo compressione & guarnizione testata',
    upgradeName: 'Pistoni & Bielle Forgiate H-Beam',
    upgradeSummary: 'Rinforza il manovellismo per reggere fino a 2.2 bar di boost in sicurezza.',
    hpDelta: 15,
    nmDelta: 25,
    boostDeltaBar: 0.15,
    iatDeltaC: 0,
  },
  timing: {
    id: 'timing',
    name: 'Distribuzione (Cinghia / Catena & Pompa Olio)',
    shortLabel: 'Distribuzione',
    system: 'Fasatura & Lubrificazione',
    description:
      'Sincronizza albero motore e alberi a camme tramite pulegge dentate e tenditore; nei motori EB2 comanda anche l’immersione in olio.',
    healthyVoltage: '5.0 V (sensore fase Hall)',
    healthyOhms: '480 Ω (attuatore VVT)',
    faultDtc: 'P0524 / P0016',
    faultTitle: 'Cinghia sfaldata / Pressione olio insufficiente o fuori fase',
    faultVoltage: '0.8 V (segnale fuori soglia)',
    faultOhms: '∞ Ω (circuito / sensore bloccato)',
    oemRepairAction: 'Sostituzione Kit Distribuzione + Pulizia Succhieruola',
    upgradeName: 'Kit Distribuzione Kevlar + Tenditore Rinforzato',
    upgradeSummary: 'Elimina lo slittamento ad alti giri e stabilizza la pressione olio a caldo.',
    hpDelta: 4,
    nmDelta: 5,
    boostDeltaBar: 0,
    iatDeltaC: 0,
  },
  turbo: {
    id: 'turbo',
    name: 'Turbocompressore (VNT / WasteGate)',
    shortLabel: 'Turbina',
    system: 'Sovralimentazione',
    description:
      'Sfrutta l’energia dei gas di scarico per comprimere l’aria aspirata tramite girante fredda in alluminio e chiocciola calda.',
    healthyVoltage: '12.1 V (attuatore N75 / VNT)',
    healthyOhms: '16.5 Ω (elettrovalvola comando)',
    faultDtc: 'P0234 / P0299',
    faultTitle: 'Geometria Variabile (VNT) bloccata — Overboost Recovery',
    faultVoltage: '3.2 V (bloccata)',
    faultOhms: '94.0 Ω (avvolgimento ossidato)',
    oemRepairAction: 'Pulizia palette VNT + Sostituzione valvola N75',
    upgradeName: 'Turbina Maggiorata Billet (GT1749VB / IS38)',
    upgradeSummary: 'Girante fresata dal pieno + mappa Stage 2: spinta violenta fino a limitatore!',
    hpDelta: 58,
    nmDelta: 95,
    boostDeltaBar: 0.55,
    iatDeltaC: 6,
  },
  intake_maf: {
    id: 'intake_maf',
    name: 'Aspirazione & Debimetro (MAF)',
    shortLabel: 'Aspirazione / MAF',
    system: 'Aria & Sensori',
    description:
      'Convoglia aria filtrata verso il compressore e misura esattamente i grammi/secondo di massa aria aspirata.',
    healthyVoltage: '1.25 – 4.40 V (segnale MAF)',
    healthyOhms: '2.4 kΩ (sensore temp. aria)',
    faultDtc: 'P0101',
    faultTitle: 'Segnale Debimetro (MAF) starato / sporco d’olio',
    faultVoltage: '0.35 V (piatto / contaminato)',
    faultOhms: '98.0 kΩ (filo caldo incrostato)',
    oemRepairAction: 'Pulizia o Sostituzione Debimetro Bosch OEM',
    upgradeName: 'Cold Air Intake Conico + Tubo Siliconico',
    upgradeSummary: 'Riduce perdite di carico in aspirazione e sblocca il suono turbo ("stututu").',
    hpDelta: 12,
    nmDelta: 18,
    boostDeltaBar: 0.05,
    iatDeltaC: -4,
  },
  intercooler: {
    id: 'intercooler',
    name: 'Intercooler Aria-Aria + Manicotti',
    shortLabel: 'Intercooler',
    system: 'Raffreddamento Carica',
    description:
      'Abbassa la temperatura dell’aria compressa dalla turbina rendendola più densa di ossigeno prima che entri nei cilindri.',
    healthyVoltage: '2.5 V (sensore MAP integrato)',
    healthyOhms: '1.8 kΩ',
    faultDtc: 'P0299',
    faultTitle: 'Manicotto fessurato / Perdita pressione boost',
    faultVoltage: '0.9 V (pressione insufficiente)',
    faultOhms: '1.8 kΩ',
    oemRepairAction: 'Sostituzione manicotto intercooler & fascette',
    upgradeName: 'Intercooler Frontale Maggiorato Alluminio (S3/Forge)',
    upgradeSummary: 'Crollo drastico della temperatura aria aspirata (-22°C IAT) sotto carico.',
    hpDelta: 16,
    nmDelta: 24,
    boostDeltaBar: 0.06,
    iatDeltaC: -22,
  },
  coils: {
    id: 'coils',
    name: 'Bobine Accensione & Iniezione Diretta',
    shortLabel: 'Bobine / Iniettori',
    system: 'Accensione & Carburante',
    description:
      'Bobine individuali ad alta tensione (o iniettori ad alta pressione sui diesel) dedicate a ciascun cilindro.',
    healthyVoltage: '12.0 V + impulso ECU 5 V',
    healthyOhms: '1.2 Ω (primario bobina)',
    faultDtc: 'P0302',
    faultTitle: 'Mancata accensione Cilindro #2 (Misfire a 3 cilindri)',
    faultVoltage: '12.0 V (nessun impulso secondario)',
    faultOhms: '∞ Ω (circuito aperto)',
    oemRepairAction: 'Sostituzione Bobina Cilindro #2 + Candele',
    upgradeName: 'Bobine Red-Top Racing + Candele Iridium Fredde',
    upgradeSummary: 'Scintilla ad alta energia garantita anche a oltre 1.8 bar di sovralimentazione.',
    hpDelta: 8,
    nmDelta: 12,
    boostDeltaBar: 0,
    iatDeltaC: 0,
  },
  egr_downpipe: {
    id: 'egr_downpipe',
    name: 'Collettore Scarico, EGR & Downpipe',
    shortLabel: 'Scarico / EGR',
    system: 'Gas di Scarico',
    description:
      'Raccoglie i gas caldi verso il catalizzatore/DPF; la valvola EGR ricircola parte dei gas per contenere gli NOx.',
    healthyVoltage: '5.0 V (potenziometro EGR)',
    healthyOhms: '8.5 Ω (solenoide EGR)',
    faultDtc: 'P0401',
    faultTitle: 'Valvola EGR bloccata da fuliggine',
    faultVoltage: '4.9 V (bloccata chiusa/aperta)',
    faultOhms: '45.0 Ω',
    oemRepairAction: 'Pulizia / Sostituzione Valvola EGR',
    upgradeName: 'Downpipe Sportivo Inox 200 Celle + Scarico R32',
    upgradeSummary: 'Abbassa contropressione e temperature allo scarico liberando sound e coppia.',
    hpDelta: 24,
    nmDelta: 38,
    boostDeltaBar: 0.1,
    iatDeltaC: 0,
  },
  battery: {
    id: 'battery',
    name: 'Batteria 12V AGM & Cablaggio ECU',
    shortLabel: 'Batteria 12V',
    system: 'Alimentazione Elettrica',
    description:
      'Fornisce tensione stabile a motorino d’avviamento, centralina motore, relè e sensori di bordo.',
    healthyVoltage: '12.7 V (spenta) / 14.3 V (accesa)',
    healthyOhms: '0.01 Ω (resistenza interna bassa)',
    faultDtc: 'U0100 / P0562',
    faultTitle: 'Tensione batteria critica (10.8 V) — Spie casuali CAN-Bus',
    faultVoltage: '10.8 V (cella in solfatazione)',
    faultOhms: '0.18 Ω (alta resistenza interna)',
    oemRepairAction: 'Sostituzione Batteria 12V AGM + Reset Relè',
    upgradeName: 'Batteria Leggera LiFePO4 Motorsport (-12 kg)',
    upgradeSummary: 'Tensione granitica a 13.4 V e 12 kg in meno sull’avantreno.',
    hpDelta: 2,
    nmDelta: 0,
    boostDeltaBar: 0,
    iatDeltaC: 0,
  },
};

export const ENGINE_PART_LIST: EnginePartSpec[] = Object.values(ENGINE_PARTS_SPECS);

export function getPartSpecsForPowertrain(
  layout: PowertrainLayout,
): Record<EnginePartId, EnginePartSpec> {
  if (layout === 'elettrico') {
    return {
      ...ENGINE_PARTS_SPECS,
      block: {
        ...ENGINE_PARTS_SPECS.block,
        name: 'Unità Propulsiva Elettrica PMSM',
        shortLabel: 'Motore PMSM',
        system: 'Trazione Elettrica',
        description:
          'Motore sincrono a magneti permanenti (0 cilindri) raffreddato a glicole: eroga coppia istantanea fino a 14.000 giri.',
        healthyVoltage: '398 V AC trifase',
        healthyOhms: '0.08 Ω (avvolgimenti statore)',
        faultDtc: 'P0A7A',
        faultTitle: 'Squilibrio isolamento statore / Surriscaldamento Drive Unit',
        oemRepairAction: 'Lavaggio circuito raffreddamento + verifica isolamento HV',
        upgradeName: 'Mappa Coppia Inverter Performance + Cuscinetti Ceramici',
        hpDelta: 45,
        nmDelta: 85,
        boostDeltaBar: 0,
        iatDeltaC: 0,
      },
      timing: {
        ...ENGINE_PARTS_SPECS.timing,
        name: 'Riduttore Monomarcia & Differenziale EV',
        shortLabel: 'Riduttore EV',
        system: 'Trasmissione Diretta',
        description: 'Ingranaggeria a rapporto fisso in bagno d’olio (niente cinghie né frizioni!).',
        healthyVoltage: '5.0 V (resolver angolare)',
        healthyOhms: '24 Ω',
        faultDtc: 'P0700',
        faultTitle: 'Sensore resolver fuori calibrazione / Olio riduttore esausto',
        oemRepairAction: 'Calibrazione Resolver + Cambio Olio Riduttore',
        upgradeName: 'Differenziale Autobloccante Torsen EV',
        hpDelta: 0,
        nmDelta: 20,
      },
      turbo: {
        ...ENGINE_PARTS_SPECS.turbo,
        name: 'Inverter SiC Alta Tensione (400/800V)',
        shortLabel: 'Inverter',
        system: 'Elettronica di Potenza',
        description: 'Converte la corrente continua della batteria HV in trifase per il motore elettrico.',
        healthyVoltage: '400 V DC Bus',
        healthyOhms: '> 500 MΩ (isolamento)',
        faultDtc: 'P0A94',
        faultTitle: 'Derating termico / Modulo IGBT-SiC fuori soglia',
        oemRepairAction: 'Spurgo circuito inverter & sostituzione sensore NTC',
        upgradeName: 'Modulo SiC Unlock Track Mode',
        hpDelta: 55,
        nmDelta: 90,
        boostDeltaBar: 0,
      },
      intake_maf: {
        ...ENGINE_PARTS_SPECS.intake_maf,
        name: 'Caricatore di Bordo (OBC 11/22 kW)',
        shortLabel: 'Caricatore OBC',
        system: 'Ricarica AC',
        description: 'Raddrizzatore integrato che gestisce la ricarica dalle colonnine in corrente alternata.',
        healthyVoltage: '230 V / 400 V AC in ingresso',
        healthyOhms: '680 Ω (Resistenza PP Tipo 2)',
        faultDtc: 'U029A',
        faultTitle: 'Fase OBC bloccata — Ricarica lenta a 3.7 kW',
        oemRepairAction: 'Sostituzione modulo filtro/relè OBC',
        upgradeName: 'Modulo Upgrade Ricarica Trifase 22 kW',
        hpDelta: 0,
        nmDelta: 0,
      },
      intercooler: {
        ...ENGINE_PARTS_SPECS.intercooler,
        name: 'Sistema Raffreddamento & Pompa di Calore HV',
        shortLabel: 'Raffreddamento',
        system: 'Gestione Termica HV',
        description: 'Mantiene pacco batteria e inverter nella finestra ottimale 20–35°C.',
        upgradeName: 'Valvola Octovalve ad Alta Portata + Glicole Low-Conductivity',
        hpDelta: 5,
        nmDelta: 0,
        iatDeltaC: -18,
      },
      coils: {
        ...ENGINE_PARTS_SPECS.coils,
        name: 'Circuito Sicurezza HVIL Alta Tensione',
        shortLabel: 'HVIL',
        system: 'Alta Tensione',
        description: 'Linee corazzate arancioni 400V con circuito di sicurezza Interlock Loop (HVIL).',
        healthyVoltage: '12.0 V loop HVIL chiuso',
        healthyOhms: '< 2.0 Ω (continuità HVIL)',
        faultDtc: 'P0A0D',
        faultTitle: 'Circuito Interlock Alta Tensione (HVIL) aperto',
        oemRepairAction: 'Inserimento corretto Service Plug HV + reset BMS',
        upgradeName: 'Busbar Rame Rivestito Argento Bassa Resistenza',
        hpDelta: 6,
        nmDelta: 10,
      },
      egr_downpipe: {
        ...ENGINE_PARTS_SPECS.egr_downpipe,
        name: 'Pacco Batterie HV & Convertitore DC-DC',
        shortLabel: 'Pacco Batterie HV',
        system: 'Accumulo & Conversione 400V→12V',
        description: 'Pacco celle litio ad alta tensione con convertitore DC-DC per la ricarica della batteria servizi 12V.',
        healthyVoltage: '398 V HV / 14.4 V DC servizi',
        faultDtc: 'P0A09',
        faultTitle: 'Convertitore DC-DC / Modulo HV in protezione termica',
        oemRepairAction: 'Verifica moduli HV & sostituzione fusibile DC-DC',
        upgradeName: 'Gestione Termica Batterie Track Pre-Conditioning',
        hpDelta: 0,
        nmDelta: 0,
      },
      battery: {
        ...ENGINE_PARTS_SPECS.battery,
        name: 'Batteria Ausiliaria 12V & Centralina BMS',
        shortLabel: 'Batteria 12V',
        system: 'Logica & Risveglio Contattori',
        description: 'Senza 12V sana i contattori HV non chiudono e l’EV resta immobile anche con 100% di carica!',
      },
    };
  }

  if (layout === 'diesel') {
    return {
      ...ENGINE_PARTS_SPECS,
      coils: {
        ...ENGINE_PARTS_SPECS.coils,
        name: 'Iniettori Common Rail / PDE + Candelette Preriscaldo',
        shortLabel: 'Iniettori / Candelette',
        system: 'Iniezione Alta Pressione',
        description:
          'Iniettori ad alta pressione (1.600–2.500 bar) e candelette per avviamenti a freddo e rigenerazione.',
        healthyVoltage: '12 V (candelette) / 70 V picco piezo',
        healthyOhms: '0.8 Ω (candeletta sana)',
        faultDtc: 'P0202 / P0672',
        faultTitle: 'Iniettore Cilindro #2 fuori correzione / Candeletta bruciata',
        oemRepairAction: 'Revisione Iniettore / Cablaggio Testata PDE + Candeletta',
        upgradeName: 'Punte Polverizzatori Maggiorate +80% (+Stage 2)',
        hpDelta: 22,
        nmDelta: 48,
      },
      egr_downpipe: {
        ...ENGINE_PARTS_SPECS.egr_downpipe,
        name: 'Valvola EGR, Scambiatore & Filtro Antiparticolato DPF',
        shortLabel: 'EGR / DPF',
        system: 'Abbattimento NOx / PM',
        description: 'Gestisce ricircolo gas e cattura particolato PM10 sui motori Euro 4/5/6 diesel.',
        faultDtc: 'P0401 / P2463',
        faultTitle: 'EGR incrostata / Intasamento DPF critico',
      },
    };
  }

  if (layout === 'ibrido') {
    return {
      ...ENGINE_PARTS_SPECS,
      turbo: {
        ...ENGINE_PARTS_SPECS.turbo,
        name: 'Inverter PCU Ibrido + Modulo Sovralimentazione',
        shortLabel: 'PCU Ibrida / HV',
        system: 'Sistema Ibrido Combinato',
        description: 'Coordina motore termico a ciclo Atkinson/Miller e motore elettrico di trazione.',
        hpDelta: 25,
        nmDelta: 45,
      },
    };
  }

  return ENGINE_PARTS_SPECS;
}

function buildDynamicBlockSpec(
  vehicle: VehicleModel,
  engine?: EngineWiki,
): { name: string; description: string } {
  if (vehicle.engineLayout === 'EV' || vehicle.aspiration === 'ev') {
    return {
      name: 'Unità Propulsiva Elettrica PMSM',
      description:
        'Motore elettrico sincrono a magneti permanenti (0 cilindri) con statore raffreddato a glicole e coppia istantanea.',
    };
  }

  const aspLabel =
    vehicle.aspiration === 'biturbo'
      ? 'Biturbo'
      : vehicle.aspiration === 'turbo'
        ? 'Turbo'
        : vehicle.aspiration === 'volumetrico'
          ? 'Volumetrico'
          : 'Aspirato';

  const layoutNames: Record<Exclude<VehicleModel['engineLayout'], 'EV'>, string> = {
    L3: `Monoblocco & Testata 3 Cilindri in Linea (L3)`,
    L4: `Monoblocco & Testata 4 Cilindri in Linea (L4)`,
    L5: `Monoblocco & Testata 5 Cilindri in Linea (L5)`,
    L6: `Monoblocco & Testata 6 Cilindri in Linea (L6)`,
    V6: `Monoblocco & Testata V6 ${aspLabel}`,
    V8: `Monoblocco & Testata V8 ${aspLabel}`,
    V10: `Monoblocco & Testata V10 ${aspLabel}`,
    V12: `Monoblocco & Testata V12 ${aspLabel}`,
    W16: `Monoblocco & Testata W16 Quad-Turbo`,
    Boxer4: `Monoblocco & Testata Boxer 4 Cilindri ${aspLabel}`,
    Flat6: `Monoblocco & Testata Flat-6 ${aspLabel}`,
  };

  const name = layoutNames[vehicle.engineLayout];
  const cylWord = `${vehicle.cylinders} cilindri`;
  const fuelNote = engine?.fuelType ? ` (${engine.fuelType})` : '';
  return {
    name,
    description: `Basamento reale a ${cylWord} (${vehicle.engineLayout} · ${aspLabel})${fuelNote} con albero motore, testata, coppa olio e distribuzione dedicata.`,
  };
}

/**
 * Genera gli 8 componenti del Simulator 100% coerenti con architettura, cilindri e aspirazione dell'auto:
 * - Zero testi hardcoded "4 Cilindri"
 * - Su aspirati (es. 1.0 FireFly Hybrid, MX-5 2.0 Skyactiv-G): niente Turbina né Intercooler (sostituiti da Corpo Farfallato / Radiatore o Sistema BSG & Batteria Litio 12V)
 * - Su EV: solo componenti elettrici reali.
 */
export function getPartSpecsForVehicle(
  vehicle?: VehicleModel,
  engine?: EngineWiki,
  fallbackLayout: PowertrainLayout = 'benzina',
): Record<EnginePartId, EnginePartSpec> {
  const layout: PowertrainLayout =
    vehicle?.aspiration === 'ev'
      ? 'elettrico'
      : engine
        ? getPowertrainLayoutFromFuel(engine.fuelType)
        : fallbackLayout;

  const base = getPartSpecsForPowertrain(layout);
  if (!vehicle) return base;

  const dynBlock = buildDynamicBlockSpec(vehicle, engine);
  const result: Record<EnginePartId, EnginePartSpec> = {
    ...base,
    block: {
      ...base.block,
      name: dynBlock.name,
      description: dynBlock.description,
    },
  };

  if (layout === 'elettrico') {
    return result;
  }

  // Aggiorna descrizione Bobine / Iniettori con il numero reale di cilindri
  if (layout === 'diesel') {
    result.coils = {
      ...result.coils,
      description: `${vehicle.cylinders} iniettori ad alta pressione (1.600–2.500 bar) e candelette preriscaldo dedicati ai ${vehicle.cylinders} cilindri.`,
    };
  } else {
    result.coils = {
      ...result.coils,
      description: `${vehicle.cylinders} bobine di accensione individuali ad alta tensione e candele dedicate ai ${vehicle.cylinders} cilindri.`,
    };
  }

  // Motori ASPIRATI: rimuovi Turbina e Intercooler sostituendoli con componenti reali!
  if (vehicle.aspiration === 'aspirato') {
    if (layout === 'ibrido') {
      // Mild / Full Hybrid aspirato (es. Fiat 500 / Panda 1.0 FireFly Hybrid, Toyota Corolla Hybrid)
      result.turbo = {
        ...result.turbo,
        name: 'Sistema BSG 12V / Motogeneratore Ibrido',
        shortLabel: 'Sistema BSG',
        system: 'Assistenza Mild / Full Hybrid',
        description:
          'Motogeneratore elettrico a cinghia (BSG) o unità ibrida che recupera energia in frenata e assiste il motore aspirato in ripartenza.',
        healthyVoltage: '12.6 – 14.4 V (BSG / inverter ibrido)',
        healthyOhms: '0.3 Ω (avvolgimenti BSG)',
        faultDtc: 'P0A94',
        faultTitle: 'Sistema BSG / Assistenza ibrida disabilitata',
        faultVoltage: '9.8 V (sotto soglia)',
        faultOhms: '∞ Ω',
        oemRepairAction: 'Ripristino cinghia BSG & calibrazione modulo ibrido',
        upgradeName: 'Cinghia Rinforzata BSG + Calibrazione Recupero',
        upgradeSummary: 'Migliora fluidità Start&Stop e prontezza di coppia ai bassi giri.',
        hpDelta: 4,
        nmDelta: 10,
        boostDeltaBar: 0,
        iatDeltaC: 0,
      };
      result.intercooler = {
        ...result.intercooler,
        name: 'Batteria Ausiliaria Litio 12V / Pacco HV',
        shortLabel: 'Batteria Litio 12V',
        system: 'Accumulo Ibrido',
        description:
          'Batteria dedicata al sistema ibrido (litio 12V sotto il sedile su FireFly Hybrid o pacco HV su Full Hybrid) per veleggiamento e recupero energia.',
        healthyVoltage: '13.2 V (litio ausiliaria OK)',
        healthyOhms: '0.02 Ω (resistenza interna)',
        faultDtc: 'P0A80',
        faultTitle: 'Celle batteria ausiliaria litio degradate / veleggiamento inattivo',
        faultVoltage: '10.6 V',
        faultOhms: '0.24 Ω',
        oemRepairAction: 'Bilanciamento / sostituzione batteria litio ausiliaria',
        upgradeName: 'Modulo Litio Ad Alta Capacità + Ventola Raffreddamento',
        upgradeSummary: 'Mantiene il supporto elettrico costante anche nel traffico estivo.',
        hpDelta: 2,
        nmDelta: 5,
        boostDeltaBar: 0,
        iatDeltaC: -4,
      };
    } else {
      // Aspirato puro (es. MX-5 2.0 Skyactiv-G, Golf V R32, Ferrari 458, Panda 1.2 GPL)
      result.turbo = {
        ...result.turbo,
        name: 'Corpo Farfallato & Collettore Aspirazione',
        shortLabel: 'Corpo Farfallato',
        system: 'Aspirazione Atmosferica',
        description:
          'Valvola a farfalla motorizzata (drive-by-wire) e plenum aspirazione accordato per massimizzare il riempimento volumetrico senza sovralimentazione.',
        healthyVoltage: '0.6 – 4.5 V (doppio potenziometro TPS)',
        healthyOhms: '3.2 Ω (motorino farfalla)',
        faultDtc: 'P0505 / P2111',
        faultTitle: 'Corpo farfallato sporco / Minimo instabile',
        faultVoltage: '0.15 V (bloccato)',
        faultOhms: '48.0 Ω',
        oemRepairAction: 'Pulizia corpo farfallato & adattamento minimo',
        upgradeName: 'Corpo Farfallato Maggiorato + Plenum Aspirazione',
        upgradeSummary: 'Risposta immediata al pedale gas e respiro migliore oltre i 5.500 giri.',
        hpDelta: 10,
        nmDelta: 12,
        boostDeltaBar: 0,
        iatDeltaC: -2,
      };
      result.intercooler = {
        ...result.intercooler,
        name: 'Radiatore Acqua & Termostato Motore',
        shortLabel: 'Radiatore Acqua',
        system: 'Raffreddamento Motore',
        description:
          'Scambiatore liquido refrigerante, valvola termostatica ed elettroventola per mantenere costante la temperatura di esercizio a 90°C.',
        healthyVoltage: '5.0 V (sensore ECT liquido)',
        healthyOhms: '2.2 kΩ (NTC a 20°C)',
        faultDtc: 'P0128',
        faultTitle: 'Termostato bloccato aperto / Temperatura acqua anomala',
        faultVoltage: '4.8 V (motore freddo)',
        faultOhms: '14.0 kΩ',
        oemRepairAction: 'Sostituzione termostato & spurgo circuito liquido',
        upgradeName: 'Radiatore Alluminio Maggiorato + Manicotti Silicone',
        upgradeSummary: 'Temperature acqua granitiche anche in guida sportiva estiva.',
        hpDelta: 0,
        nmDelta: 0,
        boostDeltaBar: 0,
        iatDeltaC: -12,
      };
    }
  } else if (vehicle.aspiration === 'volumetrico') {
    result.turbo = {
      ...result.turbo,
      name: 'Compressore Volumetrico (Supercharger)',
      shortLabel: 'Compressore Vol.',
      system: 'Sovralimentazione Meccanica',
      description:
        'Compressore volumetrico azionato direttamente dall’albero motore tramite cinghia: pressione immediata fin dal minimo senza turbo-lag.',
      upgradeName: 'Puleggia Compressore Ridotta + Cinghia Rinforzata',
      upgradeSummary: 'Aumenta i giri rotori e regala spinta brutale ai bassi e medi regimi.',
    };
  }

  return result;
}

export const SIMULATOR_SCENARIOS: SimulatorScenario[] = [
  {
    id: 'free-dyno',
    badge: 'CARFIX DIAGNOSTIC LAB',
    title: 'Sistema OK · Banco Prova Libero',
    vehicleName: 'Veicolo Selezionato',
    powertrain: 'benzina',
    baseHp: 200,
    baseNm: 280,
    customerComplaint:
      'Nessun guasto attivo: seleziona una vettura dal VehiclePicker qui sopra e scegli una diagnosi oppure testa liberamente sensori, upgrade e curve Dyno.',
    hint: 'Alterna Vista Vano Motore e Viewer 3D CAD, accelera sul banco prova o scollega un componente per generare un errore OBD-II.',
    initialFaults: {},
  },
];

/**
 * Genera SOLO diagnosi 100% coerenti con l'auto, il motore e l'alimentazione selezionati.
 * Se il motore ha un difetto noto nella Wiki (es. 1.2 PureTech, 1.9 TDI BXE, 2.0 TSI, BMW N47),
 * lo propone come prima diagnosi dedicata subito dopo "Sistema OK · Banco Prova Libero".
 */
export function getScenariosForVehicle(
  vehicle: VehicleModel,
  engine?: EngineWiki,
): SimulatorScenario[] {
  const layout = getPowertrainLayoutFromFuel(engine?.fuelType ?? 'Benzina');
  const diagClass = detectDiagnosticPowertrainClass(vehicle, engine);
  const fullName = `${vehicle.brand} ${vehicle.model}`;
  const engineCode = engine?.code ?? '';

  const freeMode: SimulatorScenario = {
    id: 'free-dyno',
    badge: 'SISTEMA OK',
    title: 'Sistema OK · Banco Prova Libero',
    vehicleName: fullName,
    powertrain: layout,
    baseHp: vehicle.powerHp,
    baseNm: vehicle.torqueNm,
    customerComplaint: `Centralina pulita su ${fullName} (${engineCode || layout.toUpperCase()}): testa liberamente acceleratore, curva Dyno, Multimetro e upgrade o seleziona un guasto coerente dal menu Diagnosi qui sopra.`,
    hint: 'Alterna Vista Vano Motore e Viewer 3D CAD o scollega uno spinotto per verificare subito la reazione OBD-II.',
    initialFaults: {},
  };

  const dedicated: SimulatorScenario[] = [];
  if (engine?.id === 'stellantis-12-puretech') {
    dedicated.push({
      id: 'wiki-puretech-oil',
      badge: 'DIFETTO WIKI · EB2',
      title: 'Cinghia a bagno d’olio / Spia pressione olio (P0524)',
      vehicleName: fullName,
      powertrain: layout,
      baseHp: vehicle.powerHp,
      baseNm: vehicle.torqueNm,
      dtcCode: 'P0524',
      customerComplaint:
        '"Al minimo al semaforo si accende la spia rossa pressione olio e il pedale freno diventa duro: classico sintomo di residui cinghia EB2 nella succhieruola."',
      hint: 'Ispeziona la Distribuzione (pin 2), verifica la caduta pressione olio sul banco e misura i valori con il Multimetro.',
      initialFaults: { timing: true },
      isWikiDedicated: true,
    });
  } else if (engine?.id === 'vag-19-tdi') {
    dedicated.push({
      id: 'wiki-tdi-bxe-oil',
      badge: 'DIFETTO WIKI · 1.9 TDI',
      title: 'Pressione olio / Bronzine BXE & Recovery VNT (P0524)',
      vehicleName: fullName,
      powertrain: layout,
      baseHp: vehicle.powerHp,
      baseNm: vehicle.torqueNm,
      dtcCode: 'P0524',
      customerComplaint:
        '"Su 1.9 TDI BXE/BLS oltre i 160.000 km la pressione olio a caldo cala al minimo e il motore entra in protezione: verifica lubrificazione e geometria variabile."',
      hint: 'Controlla Pressione Olio sul banco, ispeziona Distribuzione/Lubrificazione (pin 2) e verifica lo scanner OBD-II.',
      initialFaults: { timing: true },
      isWikiDedicated: true,
    });
  } else if (engine?.id === 'vag-ea888-gen3' || engine?.id === 'vag-ea888-gen2') {
    dedicated.push({
      id: 'wiki-tsi-coils',
      badge: 'DIFETTO WIKI · 2.0 TSI',
      title: 'Bobine accensione 2.0 TSI — Motore a 3 cilindri (P0300)',
      vehicleName: fullName,
      powertrain: layout,
      baseHp: vehicle.powerHp,
      baseNm: vehicle.torqueNm,
      dtcCode: 'P0300',
      customerComplaint:
        '"Sotto carico in 3ª/4ª il 2.0 TSI strappa forte e la spia motore lampeggia: bobina originale in dispersione termica."',
      hint: 'Leggi P0300 nello Scanner OBD-II, misura la resistenza sulle Bobine (pin 6) e sostituiscile o monta le bobine rosse R8.',
      initialFaults: { coils: true },
      isWikiDedicated: true,
    });
  } else if (engine?.id === 'bmw-n47') {
    dedicated.push({
      id: 'wiki-n47-chain',
      badge: 'DIFETTO WIKI · BMW N47',
      title: 'Catena distribuzione N47 allungata / Fuori fase (P0016)',
      vehicleName: fullName,
      powertrain: layout,
      baseHp: vehicle.powerHp,
      baseNm: vehicle.torqueNm,
      dtcCode: 'P0016',
      customerComplaint:
        '"Si sente un marcato sfregamento metallico (maracas) tra 1.500 e 2.000 giri lato volano: allungamento catena distribuzione N47."',
      hint: 'Seleziona Distribuzione (pin 2) e verifica la fase col Multimetro prima di procedere alla sostituzione kit.',
      initialFaults: { timing: true },
      isWikiDedicated: true,
    });
  }

  let baseScenarios: SimulatorScenario[] = [];

  if (diagClass === 'diesel_turbo') {
    baseScenarios = [
      {
        id: 'diesel-overboost',
        badge: 'DIESEL TURBO · P0234',
        title: 'Recovery sovralimentazione / Geometria VNT (P0234)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0234',
        customerComplaint:
          '"In autostrada in salita supero i 3.000 giri e l’auto taglia potenza di colpo finché non spengo e riaccendo il quadro."',
        hint: 'Usa Scanner OBD-II e Multimetro sulla Turbina VNT (pin 3) per sbloccare la geometria variabile.',
        initialFaults: { turbo: true },
      },
      {
        id: 'diesel-egr-dpf',
        badge: 'DIESEL TURBO · P0401',
        title: 'EGR / DPF intasato — Flusso insufficiente (P0401)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0401',
        customerComplaint:
          '"Spia avaria motore fissa dopo settimane di guida urbana, consumi saliti e fumo allo scarico in ripresa."',
        hint: 'Controlla EGR / DPF (pin 7) con il Multimetro e ripristina la valvola bloccata.',
        initialFaults: { egr_downpipe: true },
      },
      {
        id: 'diesel-injectors',
        badge: 'DIESEL TURBO · P0302',
        title: 'Iniettori / Candelette — Avviamento irregolare (P0302)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0302',
        customerComplaint:
          '"A freddo il diesel gira zoppo per i primi minuti con forte vibrazione al minimo e odore di gasolio incombusto."',
        hint: 'Ispeziona Iniettori / Candelette (pin 6) e misura tensione e impedenza con il Multimetro.',
        initialFaults: { coils: true },
      },
      {
        id: 'diesel-maf',
        badge: 'DIESEL TURBO · P0101',
        title: 'Sensore MAF / Debimetro starato (P0101)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0101',
        customerComplaint:
          '"L’auto è pigra sotto i 2.500 giri e non spinge in modo progressivo come prima, senza fumosità eccessiva."',
        hint: 'Misura il segnale del Debimetro / Aspirazione MAF (pin 4) col Multimetro.',
        initialFaults: { intake_maf: true },
      },
    ];
  } else if (diagClass === 'benzina_turbo') {
    baseScenarios = [
      {
        id: 'bturbo-misfire',
        badge: 'BENZINA TURBO · P0300',
        title: 'Mancata accensione bobine (P0300)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0300',
        customerComplaint:
          '"Il motore traballa al minimo e la spia gialla lampeggia appena affondo il pedale in accelerazione."',
        hint: 'Leggi P0300 su OBD-II e misura le Bobine d’accensione (pin 6) con il Multimetro.',
        initialFaults: { coils: true },
      },
      {
        id: 'bturbo-underboost',
        badge: 'BENZINA TURBO · P0299',
        title: 'Perdita pressione turbo / WasteGate (P0299)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0299',
        customerComplaint:
          '"Si sente un sibilio marcato in accelerazione e il turbo non raggiunge più la pressione nominale."',
        hint: 'Ispeziona Turbocompressore (pin 3) e verifica il boost sul banco prova.',
        initialFaults: { turbo: true },
      },
      {
        id: 'bturbo-lambda',
        badge: 'BENZINA TURBO · P0171',
        title: 'Sonda Lambda / Miscela magra (P0171)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0171',
        customerComplaint:
          '"Spia motore accesa fissa con leggero vuoto di erogazione ai medi regimi e minimo leggermente alto."',
        hint: 'Ispeziona Sonda Lambda / Scarico (pin 7) e verifica la lettura resistiva col Multimetro.',
        initialFaults: { egr_downpipe: true },
      },
      {
        id: 'bturbo-oil',
        badge: 'BENZINA TURBO · P0524',
        title: 'Pressione olio bassa / Distribuzione (P0524)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0524',
        customerComplaint:
          '"A motore caldo compare l’avviso di bassa pressione olio al minimo con ticchettio lato distribuzione."',
        hint: 'Controlla la Pressione Olio sul banco e ispeziona Distribuzione & Pompa Olio (pin 2).',
        initialFaults: { timing: true },
      },
    ];
  } else if (diagClass === 'benzina_aspirato') {
    baseScenarios = [
      {
        id: 'bna-coils',
        badge: 'BENZINA ASPIRATO · P0300',
        title: 'Bobine / Candele — Mancate accensioni (P0300)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0300',
        customerComplaint:
          '"Il motore aspirato strappa in ripresa dai bassi giri e perde regolarità al minimo."',
        hint: 'Verifica Bobine & Candele (pin 6) con OBD-II e Multimetro.',
        initialFaults: { coils: true },
      },
      {
        id: 'bna-throttle',
        badge: 'BENZINA ASPIRATO · P0505',
        title: 'Corpo farfallato / Minimo instabile (P0505)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0505',
        customerComplaint:
          '"Quando premo la frizione prima di fermarmi, il minimo oscilla tra 500 e 1.400 giri e talvolta si spegne."',
        hint: 'Ispeziona Aspirazione / Corpo Farfallato (pin 4) e controlla la tensione segnale col Multimetro.',
        initialFaults: { intake_maf: true },
      },
      {
        id: 'bna-oil',
        badge: 'BENZINA ASPIRATO · P0524',
        title: 'Pressione olio bassa / Sensore fase (P0524)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0524',
        customerComplaint:
          '"Dopo una guida brillante la spia olio lampeggia al minimo e la fasatura variabile risponde in ritardo."',
        hint: 'Verifica P. Olio sul banco prova e controlla Distribuzione / Pompa Olio (pin 2).',
        initialFaults: { timing: true },
      },
      {
        id: 'bna-battery',
        badge: 'BENZINA ASPIRATO · P0562',
        title: 'Batteria / Alternatore — Tensione bassa (P0562)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0562',
        customerComplaint:
          '"Avviamento stentato al mattino, luci che calano d’intensità e spie ABS/servosterzo accese."',
        hint: 'Misura la tensione DC sulla Batteria 12V (pin 8) con il Multimetro.',
        initialFaults: { battery: true },
      },
    ];
  } else {
    // Ibrido / Elettrico
    baseScenarios = [
      {
        id: 'ev-hvil',
        badge: 'EV / IBRIDO · P0A0D',
        title: 'Blocco sicurezza HVIL Alta Tensione (P0A0D)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0A0D',
        customerComplaint:
          '"Sul quadro compare errore sistema alta tensione (HVIL) e la trazione elettrica resta bloccata in P."',
        hint: 'Controlla il Cablaggio HV / Interlock (pin 6) con il Multimetro e ripristina il circuito.',
        initialFaults: { coils: true },
      },
      {
        id: 'ev-12v',
        badge: 'EV / IBRIDO · P0562',
        title: 'Batteria servizi 12V scarica (P0562)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0562',
        customerComplaint:
          '"Nonostante la batteria di trazione sia carica, l’auto non chiude i contattori principali all’avvio."',
        hint: 'Verifica la tensione della Batteria Servizi 12V (pin 8) col Multimetro.',
        initialFaults: { battery: true },
      },
      {
        id: 'ev-cooling',
        badge: 'EV / IBRIDO · P0A78',
        title: 'Surriscaldamento inverter / pacco batterie (P0A78)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0A78',
        customerComplaint:
          '"Dopo una ricarica rapida o salita prolungata l’auto taglia potenza in modalità tartaruga per temperatura elevata."',
        hint: 'Ispeziona il Circuito Raffreddamento Inverter/Batterie (pin 5) e controlla la temperatura sul banco.',
        initialFaults: { intercooler: true },
      },
      {
        id: 'ev-pmsm',
        badge: 'EV / IBRIDO · P0A3F',
        title: 'Sensore coppia / motore PMSM (P0A3F)',
        vehicleName: fullName,
        powertrain: layout,
        baseHp: vehicle.powerHp,
        baseNm: vehicle.torqueNm,
        dtcCode: 'P0A3F',
        customerComplaint:
          '"Frenata rigenerativa disattivata e risposta irregolare dell’acceleratore a bassa velocità."',
        hint: 'Controlla Inverter / Modulo PMSM (pin 3) tramite Scanner OBD-II e Multimetro.',
        initialFaults: { turbo: true },
      },
    ];
  }

  // Evita duplicati se la diagnosi Wiki copre già lo stesso codice DTC
  const dedicatedDtcs = new Set(dedicated.map((d) => d.dtcCode).filter(Boolean));
  const filteredBase = baseScenarios.filter((s) => !s.dtcCode || !dedicatedDtcs.has(s.dtcCode));

  return [freeMode, ...dedicated, ...filteredBase];
}
