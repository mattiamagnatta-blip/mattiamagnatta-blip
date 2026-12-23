# Podpack

Turns one podcast episode into a content pack: transcript, titles, show notes, chapters, newsletter, LinkedIn post, captions and vertical clips. It runs on your computer, with a page for reviewing everything before export.

- `app/` is the tool
- `site/` is the one-page website for the service
- `clients/` holds one settings file per client
- `packs/` is where finished folders go

## Install

You need Python 3.10 or newer, and ffmpeg.

**Mac**

```
brew install ffmpeg-full
export PATH="$(brew --prefix ffmpeg-full)/bin:$PATH"
```

Homebrew's regular `ffmpeg` can lack the caption feature this tool needs. Add the `export` line to `~/.zshrc` so it sticks.

**Windows:** `winget install Gyan.FFmpeg`. **Ubuntu or Debian:** `sudo apt install ffmpeg`.

Then, in this folder:

```
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m app doctor
```

`doctor` tells you if anything is missing.

## Connect Claude

Claude does the writing, and is the only part that costs money. Sign in once:

```
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

This bills a Claude Console account, which is separate from a claude.ai subscription.

## Use it

```
python -m app
```

1. **New episode.** Add the recording and confirm you have permission. You see the estimated cost before anything runs.
2. **Transcript.** The first run downloads the speech models (about 2 GB). Go through the flagged lines, listen, and fix or confirm them.
3. **Write-up.** Approve the updated estimate and Claude drafts the pack. Edit anything.
4. **Clips.** Play each moment, adjust it, approve it, then make the clips.
5. **Export.** Everything lands in `packs/<client>/<date> <episode>/`.

To try transcription alone: `python -m app transcribe demo/second-rise.mp3 --names "Theo Brandt, Marisol Vega"`. That demo is a made-up interview with synthetic voices, with one sentence buried in noise on purpose.

## What it checks

- **Quotes.** Anything in double quotation marks must match the transcript word for word. Only the closing punctuation may differ. Timestamps are filled in from the transcript. A quote that doesn't match blocks the export.
- **Unclear audio.** Low-confidence words, and speech that produced no words, become `[unclear]`. A clip with unclear audio in it can't be approved.
- **Doubtful words.** In careful mode two speech models listen, and every disagreement is highlighted. If both mishear a word the same way, nothing is flagged, so listen to any quote you plan to feature.
- **Clips.** Changing a clip's times withdraws its approval, and changing its captions means it has to be made again before export.

## Good to know

- There are no speaker labels. Claude is told to name a speaker only when the words make it certain. Check attributions.
- Episodes too short for 8 separate moments get fewer.
- The recording stays on this computer. The transcript text and the client's settings go to Anthropic. The default model keeps that data for 30 days.
- `workspace/`, `packs/` and your client files are left out of git because they're private. Back them up yourself.
- Model, prices and confidence levels are in `app/config.py`.

## Website

`site/` is plain HTML, so any static host works. Before publishing, set `FORM_ENDPOINT` near the bottom of `site/index.html` (until then the form says it isn't connected), replace the three `$00` prices, and settle on a name. "Podpack" is a working name.

## Tests

```
pip install pytest && python -m pytest tests
```
