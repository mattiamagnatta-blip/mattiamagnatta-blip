"""Settings that are not specific to one client."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORKSPACE = ROOT / "workspace"   # recordings and work in progress
PACKS = ROOT / "packs"           # finished folders, one per episode
CLIENTS = ROOT / "clients"       # one settings file per client
FONTS = Path(__file__).resolve().parent / "fonts"

# --- Transcription (runs on this computer, no per-minute fee) ---
TRANSCRIBE_MODES = {
    "careful": {"models": ["large-v3-turbo", "small"],
                "label": "Careful: two models listen, and every disagreement is flagged (2.1 GB download the first time)"},
    "quick": {"models": ["small"],
              "label": "Quick: one smaller model, more mistakes slip through (0.5 GB download the first time)"},
}
DEFAULT_MODE = "careful"

# Below UNCLEAR, the tool writes [unclear] instead of the word it thinks it heard.
# Between UNCLEAR and CHECK, the word is kept but highlighted for a second listen.
UNCLEAR = 0.30
CHECK = 0.60

# --- Writing (Claude API) ---
CLAUDE_MODEL = "claude-opus-5-6"
CLAUDE_EFFORT = "medium"
# US dollars per million tokens. Check https://claude.com/pricing if you change the model.
PRICE_IN, PRICE_OUT = 4.00, 20.00
PRICES_CHECKED = "December 2026"

TITLES, CAPTIONS, CLIPS = 5, 5, 8
