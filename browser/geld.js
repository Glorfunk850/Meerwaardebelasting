/* Geldbewegingen: regels uit een broker-export die geen effect hebben op de meerwaardebelasting
 * (stortingen, opnames, kapitaalverminderingen, teruggeboekte dividenden, ...), enkel ter info bewaard.
 * Ze worden apart van de transacties opgeslagen (state.cash) en gaan nooit naar de rekenkern.
 *
 * Een geldbeweging: { kind, date, amount (tekst, met teken, in `currency`; of null), currency, asset_name, description,
 *   status: "info" (nieuwe informatie) | "verwerkt" (zit al op een andere manier in de tool), remark, warn (remark is een aandachtspunt), owner, broker,
 *   import_id, import_source } */
(function (root) {
  "use strict";
  const node = typeof module !== "undefined" && module.exports;

  // soort -> [label in de lijst, groep in het importvenster]
  const KINDS = {
    STORTING: ["Storting", "Stortingen"],
    OPNAME: ["Opname", "Opnames"],
    MWB: ["Ingehouden MWB", "Ingehouden meerwaardebelasting"],
    BOD: ["Cash overnamebod", "Cash bij overnamebiedingen"],
    FRACTIE: ["Cash fractie", "Cash bij splitsingen (fracties)"],
    KAPVERM: ["Kapitaalvermindering", "Kapitaalverminderingen"],
    DIV_TERUG: ["Dividend teruggeboekt", "Teruggeboekte dividenden"],
    DUBBEL: ["Dubbele regel", "Dubbele regels bij corporate actions"],
    CA: ["Corporate action", "Andere corporate actions"],
    WISSEL: ["Wisseltransactie", "Wisseltransacties"],
    TERUGSTORTING: ["Terugstorting kosten", "Terugstortingen (kosten)"],
    TAKSRECUP: ["Taksrecuperatie", "Recuperatie buitenlandse taks"],
    KOSTEN: ["Kosten", "Kosten corporate actions"],
    STORNO: ["Geannuleerd", "Geannuleerde boekingen (storno)"],
    ANDERE: ["Andere", "Andere regels"],
  };
  const label = kind => (KINDS[kind] || KINDS.ANDERE)[0];
  const group = kind => (KINDS[kind] || KINDS.ANDERE)[1];

  /** Maakt stabiele import-id's: dezelfde inhoud krijgt een volgnummer. */
  function idMaker(prefix) {
    const seen = new Map();
    return (...parts) => {
      const base = parts.map(p => String(p ?? "")).join("|");
      const k = (seen.get(base) || 0) + 1; seen.set(base, k);
      return `${prefix}${base}|${k}`;
    };
  }

  /** Geldbewegingen uit `incoming` die nog niet in `existing` zitten (zelfde import-id). */
  function fresh(existing, incoming) {
    const have = new Set((existing || []).map(c => c.import_id).filter(Boolean));
    return (incoming || []).filter(c => !c.import_id || !have.has(c.import_id));
  }

  /** Telling per groep voor het importvenster: [{ group, kind, status, remark, count }], in volgorde van KINDS. */
  function groups(cash) {
    const map = new Map();
    for (const c of cash) {
      const key = `${c.kind}|${c.status}`;
      const g = map.get(key) || { group: group(c.kind), kind: c.kind, status: c.status, remarks: new Set(), count: 0 };
      g.count++; if (c.status === "verwerkt" && c.remark) g.remarks.add(c.remark);
      map.set(key, g);
    }
    const order = Object.keys(KINDS);
    return [...map.values()].map(g => ({ ...g, remark: [...g.remarks].join("; ") }))
      .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  }

  const api = { KINDS, label, group, idMaker, fresh, groups };
  if (node) module.exports = api; else root.GELD = api;
})(typeof window !== "undefined" ? window : globalThis);
