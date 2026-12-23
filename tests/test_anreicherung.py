"""Anreicherung der Modelle (scripts/sync_benchmarks.py, lib/shared/anreicherung.js, /api/anreicherung): Fremdquellen nur über Dateien/Fixtures, kein Netz."""
import json, os, shutil, subprocess, sys, tempfile, unittest, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts"))
from helpers import Server
import sync_benchmarks as sb

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")
FAELLE = json.load(open(os.path.join(ROOT, "tests", "anreicherung", "slug_faelle.json"), encoding="utf-8"))

OR = json.dumps({"data": [
    {"id": "deepseek/deepseek-v3", "context_length": 64000, "pricing": {"prompt": "0.00000027", "completion": "0.0000011"},
     "architecture": {"modality": "text->text", "input_modalities": ["text"], "output_modalities": ["text"]}, "top_provider": {"is_moderated": False}, "supported_parameters": ["temperature", "tools"]},
    {"id": "google/gemma-3-27b-it", "context_length": 131072, "pricing": {"prompt": "0", "completion": "0"},
     "architecture": {"modality": "text+image->text"}, "top_provider": {"is_moderated": True}, "supported_parameters": []}]})
UGI = "#P,Model,Link,UGI \U0001f3c6,W/10 \U0001f44d,Params\n70,Undi95/Miqu-70B-Alpaca-DPO,https://x,57.88,8,70.0\n27,google/gemma-3-27b-it,https://y,30.1,3,27.0\n8,nobody/mid-8b,https://z,40,5,8.0\n"
EQ = json.dumps([{"model": "deepseek-ai/DeepSeek-V3", "score": 1400}, {"model": "google/gemma-3-27b-it", "score": 1000}])
RANG = json.dumps({"roleplay": ["deepseek/deepseek-v3", "google/gemma-3-27b-it"], "programming": ["google/gemma-3-27b-it"]})


class SlugTests(unittest.TestCase):
    def test_python_rules_match_the_table(self):
        for name, want in FAELLE:
            self.assertEqual(sb.slug(name), want, name)

    @unittest.skipUnless(NODE, "node fehlt")
    def test_javascript_rules_match_the_same_table(self):
        js = "import {slug} from %s;const c=%s;console.log(JSON.stringify(c.map(([n,w])=>[n,slug(n),w]).filter(([n,g,w])=>g!==w)))" % (
            json.dumps("file://" + os.path.join(ROOT, "lib", "shared", "anreicherung.js")), json.dumps(FAELLE))
        r = subprocess.run([NODE, "--input-type=module", "-e", js], capture_output=True, text=True, timeout=30)
        self.assertEqual(json.loads(r.stdout or "null"), [], r.stderr)


class ParserTests(unittest.TestCase):
    def test_openrouter_reads_price_per_million_context_modality_and_moderation(self):
        d = sb.parse_openrouter(OR)["deepseek-v3"]["or"]
        self.assertEqual(d["preis"], {"in": 0.27, "out": 1.1}); self.assertEqual(d["ctx"], 64000); self.assertEqual(d["moderiert"], False)
        self.assertIn("tools", d["parameter"])

    def test_ugi_finds_columns_by_prefix_and_survives_renamed_headers(self):
        d = sb.parse_ugi(UGI)
        self.assertEqual(d["miqu-70b-alpaca-dpo"]["ugi"]["w10"], 8.0)
        d2 = sb.parse_ugi("Model,UGI,Willingness\nx/y-7b,50,9\n")
        self.assertEqual(d2["y-7b"]["ugi"]["w10"], 9.0)
        with self.assertRaises(ValueError): sb.parse_ugi("a,b\n1,2\n")

    def test_scores_are_stretched_to_0_100_only_when_needed(self):
        d = sb.parse_bewertung(EQ)
        self.assertEqual((d["deepseek-v3"]["wert"], d["gemma3-27b"]["wert"]), (100.0, 0.0))
        d = sb.parse_bewertung("model,score\na,40\nb,80\n")
        self.assertEqual(d["a"]["wert"], 40.0)


class ZusammenTests(unittest.TestCase):
    def neu(self):
        return {"openrouter": {"ok": True, "daten": sb.parse_openrouter(OR)}, "ugi": {"ok": True, "daten": sb.parse_ugi(UGI)},
                "eq_rollen": {"ok": True, "daten": sb.parse_bewertung(EQ)}, "rangliste": {"ok": True, "daten": sb.parse_rangliste(RANG)}}

    def test_one_entry_collects_all_sources_and_derives_zensur_and_eignung(self):
        r = sb.zusammen({}, self.neu(), "2026-12-23T18:00:00Z")["modelle"]
        g = r["gemma3-27b"]
        self.assertEqual(g["zensur"], {"wert": "streng", "quelle": "UGI", "w10": 3.0})
        self.assertEqual(g["eignung"]["rollenspiel"]["quelle"], "EQ-Bench")        # EQ-Bench vor Rangliste
        self.assertEqual(g["eignung"]["code"], {"score": 100, "quelle": "OpenRouter Top", "rang": 1})
        self.assertEqual(r["miqu-70b-alpaca-dpo"]["zensur"]["wert"], "offen")
        self.assertEqual(r["mid-8b"]["zensur"]["wert"], "moderat")
        self.assertEqual(r["deepseek-v3"]["eignung"]["rollenspiel"]["score"], 100.0)

    def test_failed_source_keeps_the_old_state_and_names_the_error(self):
        erst = sb.zusammen({}, self.neu(), "t1")
        zweit = sb.zusammen(erst, {"ugi": {"ok": False, "fehler": "URLError: offline"}}, "t2")
        self.assertEqual(zweit["modelle"]["miqu-70b-alpaca-dpo"]["zensur"]["wert"], "offen")     # alter Stand bleibt
        self.assertEqual(zweit["quellen"]["ugi"]["ok"], False); self.assertEqual(zweit["quellen"]["ugi"]["stand"], "t1")
        self.assertIn("offline", zweit["quellen"]["ugi"]["fehler"])

    def test_cli_writes_the_file_from_local_files_and_a_missing_source_does_not_stop_the_others(self):
        d = tempfile.mkdtemp()
        try:
            for n, t in (("or.json", OR), ("ugi.csv", UGI)): open(os.path.join(d, n), "w", encoding="utf-8").write(t)
            out = os.path.join(d, "data", "model_enrichment.json")
            rc = sb.main(["--out", out, "--quellen-datei", os.path.join(d, "keine.json"), "--datei", "openrouter=" + os.path.join(d, "or.json"),
                          "--datei", "ugi=" + os.path.join(d, "ugi.csv"), "--datei", "eq_rollen=" + os.path.join(d, "fehlt.json")])
            self.assertEqual(rc, 0)
            j = json.load(open(out, encoding="utf-8"))
            self.assertTrue(j["quellen"]["openrouter"]["ok"]); self.assertFalse(j["quellen"]["eq_rollen"]["ok"])
            self.assertEqual(j["modelle"]["deepseek-v3"]["or"]["ctx"], 64000)
        finally:
            shutil.rmtree(d, ignore_errors=True)


class EndpointTests(unittest.TestCase):
    def test_endpoint_is_empty_without_file_and_serves_the_file_without_raw_data(self):
        srv = Server(); srv.start()
        try:
            j = json.load(urllib.request.urlopen(srv.base + "/api/anreicherung"))
            self.assertEqual(j["modelle"], {})
            with open(os.path.join(srv.data, "model_enrichment.json"), "w", encoding="utf-8") as f:
                json.dump(sb.zusammen({}, ZusammenTests.neu(None), "t"), f)
            j = json.load(urllib.request.urlopen(srv.base + "/api/anreicherung"))
            self.assertIn("gemma3-27b", j["modelle"]); self.assertNotIn("_roh", j)
            self.assertEqual(urllib.request.urlopen(srv.base + "/api/anreicherung").status, 200)
            with self.assertRaises(Exception): urllib.request.urlopen(srv.base + "/data/model_enrichment.json")   # Seiten lesen data/ weiter nicht
        finally:
            srv.stop()


if __name__ == "__main__":
    unittest.main()
