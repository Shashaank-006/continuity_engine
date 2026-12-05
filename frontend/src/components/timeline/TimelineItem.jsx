import {
  Stethoscope,
  Pill,
  FlaskConical,
  Scissors,
  ShieldAlert,
  HeartPulse,
  Eye,
  FileText,
} from "lucide-react";
import StatusBadge from "../common/StatusBadge";
import {
  FACT_TYPE_META,
  getFactTypeLabel,
  getVerificationTone,
} from "../../utils/formatters";

const FACT_ICONS = {
  diagnosis: Stethoscope,
  medication: Pill,
  lab_result: FlaskConical,
  procedure: Scissors,
  allergy: ShieldAlert,
  vital_sign: HeartPulse,
  observation: Eye,
  other: FileText,
};

export default function TimelineItem({ fact, documentName }) {
  const typeTone = FACT_TYPE_META[fact.fact_type]?.tone || "neutral";
  const Icon = FACT_ICONS[fact.fact_type] || FileText;
  const isVerified = fact.verification_status === "verified";

  return (
    <article className="timeline-item-card">
      <span
        className={`timeline-node-dot ${isVerified ? "" : "unverified"}`.trim()}
        aria-hidden="true"
      />
      <div className="timeline-item-top">
        <div className="fact-badges-row">
          <StatusBadge
            label={getFactTypeLabel(fact.fact_type)}
            tone={typeTone}
            icon={Icon}
          />
          <span className="badge badge-neutral mono">F{fact.id}</span>
        </div>
        <StatusBadge
          label={fact.verification_status}
          tone={getVerificationTone(fact.verification_status)}
        />
      </div>

      <div>
        <div className="timeline-item-title">{fact.name}</div>
        {fact.value && <div className="timeline-item-value">{fact.value}</div>}
      </div>

      <div className="fact-evidence-box">
        <div className="fact-evidence-label">Source Evidence</div>
        <div>“{fact.evidence}”</div>
      </div>

      <div className="timeline-item-meta">
        <span>
          Source: {documentName || `Document #${fact.document_id}`} · Page{" "}
          {fact.source_page}
        </span>
      </div>
    </article>
  );
}
