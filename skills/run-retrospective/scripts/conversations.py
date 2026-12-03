import argparse
import json
import os
import re
import sys
from datetime import datetime

REMINDER = re.compile(r'<system-reminder>.*?</system-reminder>', re.S)
COMMAND_NAME = re.compile(r'<command-name>(.*?)</command-name>', re.S)
COMMAND_ARGS = re.compile(r'<command-args>(.*?)</command-args>', re.S)
TAG = re.compile(r'</?[a-z-]+>')
SKIPPED_STARTS = (
    '<task-notification>',
    '<local-command-stdout>',
    '<local-command-stderr>',
    '<local-command-caveat>',
    'This session is being continued from a previous conversation',
)


def long_path(path):
    path = os.path.abspath(path)
    if os.name == 'nt' and not path.startswith('\\\\?\\'):
        return '\\\\?\\' + path
    return path


def claude_home():
    return os.environ.get('CLAUDE_CONFIG_DIR') or os.path.join(os.path.expanduser('~'), '.claude')


def project_folder(directory):
    encoded = re.sub(r'[^A-Za-z0-9]', '-', os.path.abspath(directory))
    return os.path.join(claude_home(), 'projects', encoded)


def records(path):
    with open(long_path(path), encoding='utf-8', errors='replace') as handle:
        for line in handle:
            line = line.strip()
            if not line:
                continue
            try:
                yield json.loads(line)
            except json.JSONDecodeError:
                continue


def message_text(record):
    if record.get('type') != 'user' or record.get('isMeta') or record.get('isSidechain') or record.get('isCompactSummary'):
        return None
    origin = record.get('origin')
    if isinstance(origin, dict) and origin.get('kind') not in (None, 'human'):
        return None
    content = (record.get('message') or {}).get('content')
    if isinstance(content, list):
        if any(block.get('type') == 'tool_result' for block in content if isinstance(block, dict)):
            return None
        content = '\n'.join(block.get('text', '') for block in content if isinstance(block, dict) and block.get('type') == 'text')
    if not isinstance(content, str):
        return None
    if content.lstrip().startswith(SKIPPED_STARTS):
        return None
    name = COMMAND_NAME.search(content)
    if name:
        args = COMMAND_ARGS.search(content)
        content = (name.group(1) + ' ' + (args.group(1) if args else '')).strip()
    content = TAG.sub('', REMINDER.sub('', content)).strip()
    return content or None


def summarise(path):
    title, first, count, started = None, None, 0, None
    for record in records(path):
        if record.get('type') == 'custom-title':
            title = record.get('customTitle') or title
        text = message_text(record)
        if text:
            count += 1
            first = first or text
            started = started or record.get('timestamp')
    return {
        'session': os.path.splitext(os.path.basename(path))[0],
        'file': path[4:] if path.startswith('\\\\?\\') else path,
        'title': title,
        'started': started,
        'lastActive': datetime.fromtimestamp(os.path.getmtime(path)).isoformat(timespec='minutes'),
        'messages': count,
        'firstMessage': (first or '')[:200],
    }


def transcripts(folder):
    if not os.path.isdir(long_path(folder)):
        sys.exit(f'No transcript folder: {folder}')
    folder = long_path(folder)
    files = [os.path.join(folder, name) for name in os.listdir(folder) if name.endswith('.jsonl')]
    return sorted(files, key=os.path.getmtime, reverse=True)


def resolve(folder, ref):
    if os.path.isfile(long_path(ref)):
        return ref
    for path in transcripts(folder):
        if os.path.basename(path).startswith(ref):
            return path
    sys.exit(f'No conversation matches: {ref}')


def list_command(args):
    folder = args.folder or project_folder(args.project)
    found = [summarise(path) for path in transcripts(folder)[:args.limit]]
    if args.match:
        needle = args.match.lower()
        found = [c for c in found if needle in (c['title'] or '').lower() or needle in c['firstMessage'].lower()]
    print(json.dumps(found, indent=2))


def messages_command(args):
    folder = args.folder or project_folder(args.project)
    for ref in args.conversations:
        path = resolve(folder, ref)
        print(f'=== {summarise(path)["title"] or os.path.basename(path)} ({os.path.basename(path)})')
        number = 0
        for record in records(path):
            text = message_text(record)
            if text:
                number += 1
                print(f'[{number}] {record.get("timestamp", "")[:16]} {text[:args.max_chars]}')
        print()


def main():
    parser = argparse.ArgumentParser(description='List Claude Code conversations and print the person\'s own messages from them.')
    parser.add_argument('--project', default=os.getcwd(), help='project directory whose conversations to read (default: current directory)')
    parser.add_argument('--folder', help='transcript folder to read directly, instead of deriving it from --project')
    commands = parser.add_subparsers(dest='command', required=True)

    listing = commands.add_parser('list', help='list conversations, most recently active first')
    listing.add_argument('--limit', type=int, default=20)
    listing.add_argument('--match', help='keep only conversations whose title or first message contains this text')
    listing.set_defaults(run=list_command)

    reading = commands.add_parser('messages', help='print the person\'s messages from conversations')
    reading.add_argument('conversations', nargs='+', help='session ids (or their first characters) or transcript file paths')
    reading.add_argument('--max-chars', type=int, default=1500)
    reading.set_defaults(run=messages_command)

    args = parser.parse_args()
    args.run(args)


if __name__ == '__main__':
    main()
