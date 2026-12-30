import { Check, Copy } from 'lucide-react';
import { Fragment, useState, type ReactNode } from 'react';
import { safeExternalHref } from '../../utils/url';

const CODE_KEYWORDS = new Set([
  'public', 'private', 'protected', 'class', 'interface', 'extends', 'implements',
  'return', 'new', 'void', 'static', 'final', 'const', 'let', 'var', 'function',
  'async', 'await', 'import', 'export', 'from', 'default', 'if', 'else', 'for',
  'while', 'try', 'catch', 'finally', 'throw', 'throws', 'switch', 'case', 'break',
  'true', 'false', 'null', 'undefined', 'this', 'super', 'package', 'record',
  'def', 'elif', 'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'UPDATE', 'DELETE',
  'CREATE', 'TABLE', 'JOIN', 'LEFT', 'INNER', 'ORDER', 'BY', 'GROUP', 'LIMIT',
  'select', 'from', 'where', 'insert', 'into', 'update', 'delete', 'create', 'table',
  'join', 'left', 'inner', 'order', 'by', 'group', 'limit', 'type', 'enum',
]);

function highlightLine(line: string): ReactNode[] {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('//') || trimmed.startsWith('#') || trimmed.startsWith('--')) {
    return [<span key="c" className="text-slate-500 italic">{line}</span>];
  }

  const tokens = line.split(/(\s+|"[^"]*"|'[^']*'|@[A-Za-z0-9_]+|[(),.;:{}[\]=<>+\-*/&|!]+)/);
  return tokens.map((tok, i) => {
    if (!tok) return null;
    if ((tok.startsWith('"') && tok.endsWith('"')) || (tok.startsWith("'") && tok.endsWith("'"))) {
      return <span key={i} className="text-emerald-300">{tok}</span>;
    }
    if (tok.startsWith('@') && tok.length > 1) {
      return <span key={i} className="text-amber-300">{tok}</span>;
    }
    if (/^\d+(\.\d+)?$/.test(tok)) {
      return <span key={i} className="text-sky-300">{tok}</span>;
    }
    if (CODE_KEYWORDS.has(tok)) {
      return <span key={i} className="text-[#60a5fa] font-medium">{tok}</span>;
    }
    return <Fragment key={i}>{tok}</Fragment>;
  });
}

export function CodeBlock({ code, language = 'text' }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failure in restricted contexts
    }
  };

  const lines = code.replace(/\n$/, '').split('\n');

  return (
    <div className="my-5 rounded-xl border border-line bg-[#0b101b] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 bg-[#0f1626] text-[11px] text-slate-400">
        <span className="font-mono uppercase tracking-wider">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-[13px] leading-relaxed font-mono text-slate-100">
        <code>
          {lines.map((line, idx) => (
            <div key={idx} className="table-row">
              <span className="table-cell pr-4 select-none text-right text-slate-600 text-xs tabular-nums">
                {idx + 1}
              </span>
              <span className="table-cell whitespace-pre">{highlightLine(line)}</span>
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-surface-subtle border border-line font-mono text-[0.88em] text-ink"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i} className="font-semibold text-ink">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i} className="italic">{part.slice(1, -1)}</em>;
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={i}
          href={safeExternalHref(linkMatch[2])}
          target="_blank"
          rel="noreferrer"
          className="text-accent-light underline underline-offset-2 hover:text-accent"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export function MarkdownRenderer({ content }: { content: string }) {
  if (!content.trim()) return null;

  const blocks: ReactNode[] = [];
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim() || 'text';
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      blocks.push(<CodeBlock key={`code-${i}`} code={codeLines.join('\n')} language={lang} />);
      i += 1;
      continue;
    }

    // Image ![alt](url)
    const imgMatch = line.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      blocks.push(
        <figure key={`img-${i}`} className="my-6">
          <img
            src={safeExternalHref(imgMatch[2])}
            alt={imgMatch[1] || 'Embedded illustration'}
            referrerPolicy="no-referrer"
            className="w-full max-h-[480px] object-cover rounded-xl border border-line bg-surface-subtle"
          />
          {imgMatch[1] && (
            <figcaption className="mt-2 text-xs text-muted text-center">{imgMatch[1]}</figcaption>
          )}
        </figure>
      );
      i += 1;
      continue;
    }

    // Headings
    if (line.startsWith('### ')) {
      blocks.push(
        <h3 key={`h3-${i}`} className="mt-6 mb-2 font-display text-lg font-bold text-ink">
          {renderInline(line.slice(4))}
        </h3>
      );
      i += 1;
      continue;
    }
    if (line.startsWith('## ')) {
      blocks.push(
        <h2 key={`h2-${i}`} className="mt-8 mb-3 font-display text-xl sm:text-2xl font-bold text-ink">
          {renderInline(line.slice(3))}
        </h2>
      );
      i += 1;
      continue;
    }
    if (line.startsWith('# ')) {
      blocks.push(
        <h1 key={`h1-${i}`} className="mt-8 mb-3 font-display text-2xl sm:text-3xl font-bold text-ink">
          {renderInline(line.slice(2))}
        </h1>
      );
      i += 1;
      continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      blocks.push(
        <blockquote
          key={`bq-${i}`}
          className="my-4 px-5 py-3.5 rounded-xl bg-surface-subtle border border-line text-sm text-muted italic"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      blocks.push(<hr key={`hr-${i}`} className="my-6 border-line" />);
      i += 1;
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-4 list-disc pl-6 space-y-1.5 text-sm sm:text-base text-muted leading-relaxed">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="my-4 list-decimal pl-6 space-y-1.5 text-sm sm:text-base text-muted leading-relaxed">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Empty line
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Paragraph
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].startsWith('#') &&
      !lines[i].startsWith('```') &&
      !lines[i].startsWith('> ') &&
      !/^[-*]\s+/.test(lines[i]) &&
      !/^\d+\.\s+/.test(lines[i])
    ) {
      para.push(lines[i]);
      i += 1;
    }
    blocks.push(
      <p key={`p-${i}`} className="my-3 text-sm sm:text-base text-muted leading-[1.75]">
        {renderInline(para.join(' '))}
      </p>
    );
  }

  return <div className="prose-editorial max-w-none">{blocks}</div>;
}
