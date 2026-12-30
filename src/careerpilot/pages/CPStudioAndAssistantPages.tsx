import {
  ArrowRight,
  Bot,
  Check,
  Copy,
  FilePenLine,
  MessageSquare,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { CPAssistantMessage, CPCoverLetter, CPJob, CPResumeVersion } from '../../types/careerpilot';
import { careerPilotApi, cpExtractError } from '../api/careerPilotApi';
import {
  CP_BTN_DANGER,
  CP_BTN_PRIMARY,
  CP_BTN_SECONDARY,
  CP_CARD,
  CP_INPUT,
  CPEmptyState,
  CPField,
  CPPageHeader,
  CPStatusTag,
  cpFormatDate,
  cpFormatDateTime,
  type CPToast,
} from '../components/CPPrimitives';

export function CPCoverLettersPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const [letters, setLetters] = useState<CPCoverLetter[]>([]);
  const [jobs, setJobs] = useState<CPJob[]>([]);
  const [resumes, setResumes] = useState<CPResumeVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftStatus, setDraftStatus] = useState<CPCoverLetter['reviewStatus']>('DRAFT');

  const [jobId, setJobId] = useState('');
  const [resumeId, setResumeId] = useState('');
  const [company, setCompany] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [tone, setTone] = useState<'PROFESSIONAL' | 'CONCISE' | 'ENTHUSIASTIC'>('PROFESSIONAL');

  const selectLetter = (item: CPCoverLetter | null) => {
    setSelectedId(item?.id || null);
    setDraftTitle(item?.title || '');
    setDraftContent(item?.content || '');
    setDraftStatus(item?.reviewStatus || 'DRAFT');
  };

  useEffect(() => {
    Promise.all([
      careerPilotApi.coverLetters.list(),
      careerPilotApi.jobs.list(),
      careerPilotApi.resumes.list(),
    ])
      .then(([cl, j, r]) => {
        setLetters(cl);
        setJobs(j);
        setResumes(r);
        if (cl[0]) selectLetter(cl[0]);
      })
      .catch((err) => onNotify({ kind: 'error', text: cpExtractError(err) }))
      .finally(() => setLoading(false));
  }, [onNotify]);

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const created = await careerPilotApi.coverLetters.draft({
        jobId: jobId || undefined,
        resumeVersionId: resumeId || undefined,
        company: company.trim() || undefined,
        roleTitle: roleTitle.trim() || undefined,
        tone,
      });
      setLetters((prev) => [created, ...prev]);
      selectLetter(created);
      onNotify({ kind: 'success', text: 'Factual cover letter draft created for review.' });
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!selectedId) return;
    setSaving(true);
    try {
      const updated = await careerPilotApi.coverLetters.update(selectedId, {
        title: draftTitle,
        content: draftContent,
        reviewStatus: draftStatus,
      });
      setLetters((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      selectLetter(updated);
      onNotify({ kind: 'success', text: 'Cover letter saved.' });
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await careerPilotApi.coverLetters.remove(id);
      const next = letters.filter((c) => c.id !== id);
      setLetters(next);
      if (selectedId === id) selectLetter(next[0] || null);
      onNotify({ kind: 'info', text: 'Cover letter deleted.' });
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      onNotify({ kind: 'error', text: 'Clipboard unavailable in this browser.' });
    }
  };

  if (loading) {
    return <div className="h-64 rounded-xl border border-[#262E3D] bg-[#1A202B] animate-pulse" />;
  }

  const activeLetter = letters.find((c) => c.id === selectedId) || null;

  return (
    <div className="space-y-6">
      <CPPageHeader
        title="Cover Letter Studio"
        subtitle="Generate editable, factual drafts grounded strictly in your real profile, resume, and target job description."
      />

      <form onSubmit={handleGenerate} className={`${CP_CARD} p-5 space-y-4`}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <CPField label="Target Job (optional)">
            <select
              value={jobId}
              onChange={(e) => {
                setJobId(e.target.value);
                const found = jobs.find((j) => j.id === e.target.value);
                if (found) {
                  setCompany(found.company);
                  setRoleTitle(found.title);
                }
              }}
              className={CP_INPUT}
            >
              <option value="">Custom target</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} — {j.company}
                </option>
              ))}
            </select>
          </CPField>
          <CPField label="Resume Version">
            <select value={resumeId} onChange={(e) => setResumeId(e.target.value)} className={CP_INPUT}>
              <option value="">Auto (Master / Latest)</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} (v{r.versionNumber})
                </option>
              ))}
            </select>
          </CPField>
          <CPField label="Company">
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g. Acme Corp"
              className={CP_INPUT}
            />
          </CPField>
          <CPField label="Role Title">
            <input
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="e.g. Backend Engineer"
              className={CP_INPUT}
            />
          </CPField>
          <CPField label="Tone">
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as 'PROFESSIONAL' | 'CONCISE' | 'ENTHUSIASTIC')}
              className={CP_INPUT}
            >
              <option value="PROFESSIONAL">Professional</option>
              <option value="CONCISE">Concise</option>
              <option value="ENTHUSIASTIC">Enthusiastic</option>
            </select>
          </CPField>
        </div>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className="text-xs text-[#9AA5B5]">
            No skills, degrees, or work history are invented. Every draft starts as <span className="text-[#F5F6F8]">DRAFT</span> for review.
          </p>
          <button type="submit" disabled={generating} className={CP_BTN_PRIMARY}>
            <Sparkles className="w-4 h-4" />
            {generating ? 'Drafting...' : 'Draft Cover Letter'}
          </button>
        </div>
      </form>

      {letters.length === 0 ? (
        <CPEmptyState
          icon={<FilePenLine className="w-5 h-5" />}
          title="No cover letters yet"
          description="Select a tracked job or enter a target role above to generate your first editable, fact-checked cover letter draft."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-2">
            {letters.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectLetter(item)}
                className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  selectedId === item.id
                    ? 'border-[#527FBD] bg-[#527FBD]/10'
                    : 'border-[#262E3D] bg-[#1A202B] hover:border-[#3E4B62]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-[#F5F6F8] truncate">{item.title}</p>
                  <CPStatusTag status={item.reviewStatus} />
                </div>
                <p className="mt-1 text-xs text-[#9AA5B5] truncate">
                  {item.company} · Updated {cpFormatDate(item.updatedAt)}
                </p>
              </button>
            ))}
          </div>

          {activeLetter && (
            <div className={`lg:col-span-8 ${CP_CARD} p-5 space-y-4`}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <CPField label="Title">
                    <input value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} className={CP_INPUT} />
                  </CPField>
                </div>
                <CPField label="Review Status">
                  <select
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value as CPCoverLetter['reviewStatus'])}
                    className={CP_INPUT}
                  >
                    <option value="DRAFT">Draft</option>
                    <option value="REVIEWED">Reviewed</option>
                    <option value="APPROVED">Approved</option>
                  </select>
                </CPField>
              </div>

              {activeLetter.usedSkills.length > 0 && (
                <p className="text-xs text-[#9AA5B5]">
                  Verified skills referenced:{' '}
                  <span className="text-[#F5F6F8]">{activeLetter.usedSkills.join(', ')}</span>
                </p>
              )}

              <CPField label="Letter Content">
                <textarea
                  rows={14}
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                  className={`${CP_INPUT} font-mono text-[13px] leading-relaxed`}
                />
              </CPField>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleDelete(activeLetter.id)}
                  className={CP_BTN_DANGER}
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(activeLetter.id, draftContent)}
                    className={CP_BTN_SECONDARY}
                  >
                    {copiedId === activeLetter.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    {copiedId === activeLetter.id ? 'Copied' : 'Copy'}
                  </button>
                  <button type="button" onClick={handleSave} disabled={saving} className={CP_BTN_PRIMARY}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const SUGGESTED_PROMPTS = [
  'Show my top job matches',
  'Analyze my skill gaps',
  'Summarize my application status and pending approvals',
  'List upcoming interviews',
  'Check my resumes and cover letters',
];

export function CPAssistantPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const [messages, setMessages] = useState<CPAssistantMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    careerPilotApi.assistant
      .history()
      .then(setMessages)
      .catch((err) => onNotify({ kind: 'error', text: cpExtractError(err) }))
      .finally(() => setLoading(false));
  }, [onNotify]);

  const sendPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setInput('');
    try {
      const res = await careerPilotApi.assistant.ask(trimmed);
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
      setInput(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  const handleClear = async () => {
    try {
      await careerPilotApi.assistant.clear();
      setMessages([]);
      onNotify({ kind: 'info', text: 'Conversation history cleared.' });
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  };

  if (loading) {
    return <div className="h-64 rounded-xl border border-[#262E3D] bg-[#1A202B] animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      <CPPageHeader
        title="AI Assistant"
        subtitle="Master Orchestrator console grounded strictly in your actual persisted CareerPilot records."
        action={
          messages.length > 0 ? (
            <button type="button" onClick={handleClear} className={CP_BTN_SECONDARY}>
              <Trash2 className="w-4 h-4" />
              Clear History
            </button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => void sendPrompt(prompt)}
            className="rounded-lg border border-[#2C3545] bg-[#1A202B] px-3 py-1.5 text-xs text-[#9AA5B5] hover:text-[#F5F6F8] hover:border-[#527FBD]/60 transition-colors cursor-pointer disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className={`${CP_CARD} flex flex-col min-h-[420px] max-h-[62vh]`}>
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="h-11 w-11 rounded-lg border border-[#2C3545] bg-[#10141C] flex items-center justify-center text-[#527FBD]">
                <MessageSquare className="w-5 h-5" />
              </div>
              <h3 className="mt-4 text-base font-medium text-[#F5F6F8]">Ask the Master Orchestrator</h3>
              <p className="mt-1.5 max-w-md text-sm text-[#9AA5B5]">
                Every response is computed from your saved jobs, profile, applications, resumes, and interviews — and logged under AI Agents.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'USER' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                    m.role === 'USER'
                      ? 'bg-[#527FBD] text-[#F5F6F8]'
                      : 'border border-[#2C3545] bg-[#10141C] text-[#F5F6F8]'
                  }`}
                >
                  {m.role === 'ASSISTANT' && m.agentName && (
                    <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#84a9dc]">
                      <Bot className="w-3.5 h-3.5" />
                      <span>{m.agentName}</span>
                    </div>
                  )}
                  <p>{m.content}</p>
                  <div className="mt-2 flex items-center justify-between gap-4 text-[11px] opacity-75">
                    <span>{cpFormatDateTime(m.createdAt)}</span>
                    {m.role === 'ASSISTANT' && m.relatedPath && (
                      <Link
                        to={m.relatedPath}
                        className="inline-flex items-center gap-1 text-[#84a9dc] hover:underline"
                      >
                        Open section
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-4 border-t border-[#262E3D] flex items-center gap-2.5">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your job matches, skill gaps, applications, or interviews..."
            className={CP_INPUT}
            disabled={sending}
          />
          <button type="submit" disabled={sending || !input.trim()} className={CP_BTN_PRIMARY}>
            <Send className="w-4 h-4" />
            {sending ? 'Running...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
}
