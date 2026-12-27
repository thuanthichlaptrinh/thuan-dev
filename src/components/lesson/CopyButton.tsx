'use client';

import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';

type Status = 'idle' | 'copied' | 'failed';

const LABELS: Record<Status, string> = { idle: 'Sao chép', copied: 'Đã chép', failed: 'Không chép được' };

export function CopyButton({ text, label = LABELS.idle }: { text: string; label?: string }) {
  const [status, setStatus] = useState<Status>('idle');

  useEffect(() => {
    if (status === 'idle') return;
    const timer = setTimeout(() => setStatus('idle'), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }

  const Icon = status === 'copied' ? Check : Copy;
  return (
    <button type="button" className="copy-button" onClick={copy}>
      <Icon size={14} aria-hidden="true" />
      <span aria-live="polite">{status === 'idle' ? label : LABELS[status]}</span>
    </button>
  );
}
