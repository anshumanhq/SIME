#!/usr/bin/env python3
"""Parse a WhatsApp exported chat (.txt) into SIME memory-item JSON drafts."""

import json
import re
import sys
from pathlib import Path
from typing import Dict, List

LINE_PATTERN = re.compile(
    r"^\[?(\d{1,2}/\d{1,2}/\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s?[APap][Mm])?)\]?\s*-?\s*([^:]+):\s*(.*)$"
)
MEDIA_SKIP = ("<Media omitted>", "This message was deleted", "image omitted", "video omitted")


def parse_chat(filepath: Path, club_slug: str = "sarec-club") -> List[Dict[str, object]]:
    items: List[Dict[str, object]] = []
    if not filepath.exists():
        raise FileNotFoundError(f"Chat export not found: {filepath}")

    with filepath.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            match = LINE_PATTERN.match(line)
            if not match:
                continue
            date_str, time_str, sender, text = match.groups()
            text = text.strip()
            if not text or len(text) < 25:
                continue
            if any(skip in text for skip in MEDIA_SKIP):
                continue

            # Basic PII redaction for 10-digit phone numbers
            redacted_text = re.sub(r"\b[6-9]\d{9}\b", "[REDACTED_PHONE]", text)

            items.append(
                {
                    "club_slug": club_slug,
                    "source": "whatsapp_export",
                    "timestamp": f"{date_str} {time_str}",
                    "author": sender.strip(),
                    "content": redacted_text,
                    "status": "draft",
                    "confidence": 0.5,
                }
            )
    return items


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: python scripts/export-wa-chat.py <chat_export.txt> [output.json] [club_slug]")
        sys.exit(1)

    input_path = Path(sys.argv[1])
    output_path = Path(sys.argv[2]) if len(sys.argv) >= 3 else Path("docs/pilot/memory-items.json")
    club_slug = sys.argv[3] if len(sys.argv) >= 4 else "sarec-club"

    items = parse_chat(input_path, club_slug=club_slug)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with output_path.open("w", encoding="utf-8") as f:
        json.dump(items, f, indent=2, ensure_ascii=False)

    print(f"Exported {len(items)} draft memory items to {output_path}")


if __name__ == "__main__":
    main()