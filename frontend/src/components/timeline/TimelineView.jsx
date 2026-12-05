import { useCallback, useEffect, useMemo, useState } from "react";
import { Calendar, Clock } from "lucide-react";
import TimelineItem from "./TimelineItem";
import LoadingSpinner from "../common/LoadingSpinner";
import EmptyState from "../common/EmptyState";
import ErrorMessage from "../common/ErrorMessage";
import { getPatientTimeline } from "../../api/timelineApi";
import { getPatientDocuments } from "../../api/documentApi";
import { FACT_TYPE_META, formatDate } from "../../utils/formatters";

export default function TimelineView({ patientId, verifiedOnly = false }) {
  const [facts, setFacts] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [includeUnverified, setIncludeUnverified] = useState(false);
  const [typeFilter, setTypeFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const effectiveIncludeUnverified = verifiedOnly ? false : includeUnverified;

  const loadTimeline = useCallback(async () => {
    if (!patientId) return;
    setLoading(true);
    setError("");
    try {
      const [timelineData, docList] = await Promise.all([
        getPatientTimeline(patientId, effectiveIncludeUnverified),
        getPatientDocuments(patientId),
      ]);
      setFacts(timelineData);
      setDocuments(docList);
    } catch (err) {
      setError(err.friendlyMessage || "Failed to load patient timeline.");
    } finally {
      setLoading(false);
    }
  }, [patientId, effectiveIncludeUnverified]);

  useEffect(() => {
    loadTimeline();
  }, [loadTimeline]);

  const documentMap = useMemo(() => {
    const map = {};
    for (const d of documents) {
      map[d.id] = d;
    }
    return map;
  }, [documents]);

  const filteredFacts = useMemo(() => {
    if (typeFilter === "all") return facts;
    return facts.filter((f) => f.fact_type === typeFilter);
  }, [facts, typeFilter]);

  const groupedByDate = useMemo(() => {
    const groups = [];
    const indexByKey = new Map();

    for (const fact of filteredFacts) {
      const key = fact.event_date || "__undated__";
      if (!indexByKey.has(key)) {
        indexByKey.set(key, groups.length);
        groups.push({
          key,
          dateLabel: fact.event_date
            ? formatDate(fact.event_date)
            : "Date Not Specified",
          isUndated: !fact.event_date,
          items: [],
        });
      }
      groups[indexByKey.get(key)].items.push(fact);
    }
    return groups;
  }, [filteredFacts]);

  return (
    <div className="page-stack">
      <div className="timeline-controls">
        <div className="toolbar-group">
          {!verifiedOnly && (
            <label className="toggle-label">
              <input
                type="checkbox"
                className="toggle-checkbox"
                checked={includeUnverified}
                onChange={(e) => setIncludeUnverified(e.target.checked)}
              />
              <span>Include unverified &amp; rejected facts</span>
            </label>
          )}
          {!effectiveIncludeUnverified && (
            <span className="badge badge-success">
              Verified Facts Only
            </span>
          )}
        </div>

        <div className="toolbar-group">
          <select
            className="form-select"
            style={{ width: "auto", minWidth: 170 }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter timeline by category"
          >
            <option value="all">All Categories</option>
            {Object.entries(FACT_TYPE_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && <LoadingSpinner label="Reconstructing clinical timeline..." />}

      {!loading && error && (
        <ErrorMessage
          title="Could not load timeline"
          message={error}
          onRetry={loadTimeline}
        />
      )}

      {!loading && !error && filteredFacts.length === 0 && (
        <div className="card">
          <EmptyState
            icon={Clock}
            title={
              effectiveIncludeUnverified
                ? "No timeline events found"
                : "No verified timeline events yet"
            }
            description={
              effectiveIncludeUnverified
                ? "No extracted clinical facts match the current filter for this patient."
                : verifiedOnly
                ? "Verified medical events will appear chronologically here once your care team reviews and confirms extracted records."
                : "Verify extracted clinical facts to populate the verified timeline, or enable 'Include unverified & rejected facts' to preview pending extractions."
            }
          />
        </div>
      )}

      {!loading && !error && groupedByDate.length > 0 && (
        <div className="timeline-wrapper">
          {groupedByDate.map((group) => (
            <section key={group.key} className="timeline-date-group">
              <div className="timeline-date-rail">
                <div
                  className={`timeline-date-chip ${
                    group.isUndated ? "undated" : ""
                  }`.trim()}
                >
                  <Calendar size={13} />
                  <span>{group.dateLabel}</span>
                </div>
              </div>
              <div className="timeline-items-column">
                {group.items.map((fact) => (
                  <TimelineItem
                    key={fact.id}
                    fact={fact}
                    documentName={documentMap[fact.document_id]?.filename}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
