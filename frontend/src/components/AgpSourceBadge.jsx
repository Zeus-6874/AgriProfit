import { Database, Eye, FlaskConical, Info } from 'lucide-react';
import { agpFormatDate } from '../utils/agpFormatters.js';

/**
 * Transparency badge showing whether data is live verified API, simulated mandi/optimizer data,
 * or preview data for backend routes not yet connected.
 */
export function AgpSourceBadge({
  source = 'live',
  observedAt,
  isSimulated = false,
  className = '',
}) {
  const isPreview = source === 'preview';
  const isDemoSandbox = source === 'demo-mock';
  const simulated = Boolean(isSimulated) || isPreview || isDemoSandbox || source === 'demo';

  let label = 'Live Verified API';
  if (isPreview) {
    label = 'Preview — not connected yet';
  } else if (isDemoSandbox) {
    label = 'Demo Sandbox (Mock Data)';
  } else if (simulated) {
    label = source && source !== 'live' ? `${source} • Simulated` : 'Simulated Estimate';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label text-label-sm whitespace-nowrap ${
        simulated
          ? 'bg-warning-container text-on-warning-container'
          : 'bg-success-container text-on-success-container'
      } ${className}`}
    >
      {isPreview ? (
        <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : simulated ? (
        <FlaskConical className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Database className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{label}</span>
      {observedAt ? (
        <span className="opacity-80 inline-flex items-center gap-1">
          <Info className="w-3 h-3" aria-hidden="true" />
          {agpFormatDate(observedAt)}
        </span>
      ) : null}
    </span>
  );
}
