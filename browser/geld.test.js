// node --test geld.test.js   (geldbewegingen: groepering, dubbels en overzicht per jaar; verzonnen gegevens)
const test = require("node:test");
const assert = require("node:assert/strict");
const G = require("./geld.js");

const c = (kind, date, amount, extra = {}) => ({ kind, date, amount, currency: "EUR", owner: "ik", broker: "Saxo", status: "info", remark: "",
  import_id: `${kind}|${date}|${amount}`, ...extra });

test("labels en groepen", () => {
  assert.equal(G.label("STORTING"), "Storting");
  assert.equal(G.group("DIV_TERUG"), "Teruggeboekte dividenden");
  assert.equal(G.label("ONBEKEND"), "Andere");
});

test("import-id's: zelfde inhoud krijgt een volgnummer", () => {
  const id = G.idMaker("x:");
  assert.equal(id("a", 1), "x:a|1|1");
  assert.equal(id("a", 1), "x:a|1|2");
  assert.equal(id("b", null), "x:b||1");
});

test("enkel nieuwe geldbewegingen", () => {
  const old = [c("STORTING", "2026-01-01", "100")];
  const inc = [c("STORTING", "2026-01-01", "100"), c("OPNAME", "2026-02-01", "-50"), { ...c("ANDERE", "2026-03-01", "1"), import_id: "" }];
  assert.deepEqual(G.fresh(old, inc).map(x => x.kind), ["OPNAME", "ANDERE"]);
  assert.equal(G.fresh(undefined, inc).length, 3);
});

test("groepen voor het importvenster: nieuw en al verwerkt apart", () => {
  const g = G.groups([
    c("OPNAME", "2026-01-02", "-5"), c("STORTING", "2026-01-01", "100"), c("STORTING", "2026-02-01", "50"),
    c("MWB", "2026-03-01", "-20", { status: "verwerkt", remark: "al bij 'Ingehouden door broker'" }),
  ]);
  assert.deepEqual(g.map(x => [x.kind, x.count, x.status, x.remark]),
    [["STORTING", 2, "info", ""], ["OPNAME", 1, "info", ""], ["MWB", 1, "verwerkt", "al bij 'Ingehouden door broker'"]]);
});
