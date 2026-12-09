# Text für ein neues Ticket bei Google (LiteRT-LM): `serve`, `top_k` und Doku

Stand 09.12.2026. Anlass: Die Maintainerin (nithyak0204) hat Ticket #2080 geschlossen und gebeten, die Vorschläge zu Dokumentation und `top_k`-Standard in einem **neuen Ticket** zu führen. Der Entwickler postet unter PythonHeinz; der Text unten ist ein Entwurf (Englisch). Belege: `docs/SCHNITTSTELLEN.md` 2.2 (Messungen 03.12.2026, Quellcode `litert-lm` 0.20.1). Tickets verlinkt: google-ai-edge/LiteRT-LM #2080.

**Titel:** `serve`: undocumented request fields, and the implicit top_k=1 makes temperature/seed ineffective for OpenAI-compatible clients

**Text:**

Follow-up to #2080 as requested by the maintainers (the engine-level sampler issue itself is a separate matter; this is about `litert-lm serve`).

**What happens:** `litert-lm serve` reads `temperature`, `top_p`, `top_k`, `seed` from the request body and builds a `SamplerConfig`. Missing fields are filled in by `_sampler_config_to_params` (`litert_lm/utils.py`) with `top_k=1`, `top_p=0.95`, `temperature=1.0`, `seed=0`. Since the OpenAI API has no `top_k`, practically every OpenAI-compatible client omits it, so every request is greedy and `temperature` and `seed` silently have no effect.

**Measured** (Pixel 9 Pro, Termux, litert-lm 0.20.1, gemma4-e2b, same prompt each time):
- without `top_k`: temperature 0 / 1.5 / 2 and seeds 1, 2, 3 all returned identical text;
- with `top_k` 40 and `top_p` 0.95: temperature 1.5 with seeds 1, 2, 3 gave three different answers, and seed 1 again reproduced the first answer word for word.

**Also found in the source (0.20.1):**
- The chat endpoint's token limit is `max_completion_tokens`; `max_tokens` is not read (`max_tokens: 60` returned 224 tokens, `max_completion_tokens: 60` returned exactly 60).
- The "CLI Configuration" page describes resolving `config.json` for `litert-lm serve` as well. In the source I read, `temperature`, `top_p`, `top_k` and `seed` from `config.json` are resolved by `run` (`run.py`, `config.py`), not by `serve`; for `serve` the file only affected engine settings (for example `backend`, `max_num_tokens`). Please correct me if I misread this.

**Suggestions:**
1. Document in the `serve` docs which request fields are read (`temperature`, `top_p`, `top_k`, `seed`, `max_completion_tokens`), which are ignored (for example `max_tokens`), and the defaults that fill in missing fields, including `top_k=1`.
2. Clarify on the configuration page which `config.json` keys apply to `serve` and which only to `run`.
3. Consider a non-greedy default for `top_k` (for example the 40 used elsewhere) when the request sends `temperature` > 0 without `top_k`, or log a warning that the request will be sampled greedily.

Thanks for looking into this.
