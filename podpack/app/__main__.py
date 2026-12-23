"""python -m app                    open the review page
python -m app transcribe FILE    transcribe one file and print it
python -m app doctor             check this computer has what it needs"""
import argparse
import threading
import webbrowser

from . import config, media, store


def main():
    p = argparse.ArgumentParser(prog="python -m app", description=__doc__,
                                formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--port", type=int, default=8765)
    p.add_argument("--no-browser", action="store_true")
    sub = p.add_subparsers(dest="command")
    t = sub.add_parser("transcribe")
    t.add_argument("file")
    t.add_argument("--mode", default=config.DEFAULT_MODE, choices=list(config.TRANSCRIBE_MODES))
    t.add_argument("--names", default="", help="full names of the people speaking, separated by commas")
    sub.add_parser("doctor")
    args = p.parse_args()

    if args.command == "doctor":
        problems = media.checks()
        print("\n".join(problems) or "ffmpeg is ready.")
        raise SystemExit(bool(problems))
    if args.command == "transcribe":
        from . import transcribe
        from .transcript import UNCLEAR, clock, text
        try:
            media.probe(args.file)
            lines, info = transcribe.run(args.file, args.mode,
                                         [n.strip() for n in args.names.split(",") if n.strip()])
        except store.UserError as e:
            raise SystemExit(str(e))
        for l in lines:
            print(f"[{clock(l['words'][0]['s'])}] {text(l['words'])}")
            for w in l["words"]:
                if w.get("check"):
                    print(f"         check “{w['t']}”" + (f", could be “{w['alt']}”" if w.get("alt") else ""))
        words = [w for l in lines for w in l["words"]]
        print(f"\n{len(words)} words from {info['audio_seconds']:.0f}s of audio in {info['seconds']:.0f}s. "
              f"{sum(w['t'] == UNCLEAR for w in words)} unclear spots, "
              f"{sum(bool(w.get('check')) for w in words)} words to double-check.")
        return

    from .server import app
    store.reset_interrupted()
    url = f"http://127.0.0.1:{args.port}"
    print(f"Podpack is running at {url}\nPress Ctrl+C to stop.")
    if not args.no_browser:
        threading.Timer(1, webbrowser.open, [url]).start()
    app.run("127.0.0.1", args.port, threaded=True)


if __name__ == "__main__":
    main()
