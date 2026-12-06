import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  FileText,
  Globe,
  Info,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import Modal from "../common/Modal";
import Button from "../common/Button";
import LoadingSpinner from "../common/LoadingSpinner";
import ErrorMessage from "../common/ErrorMessage";
import StatusBadge from "../common/StatusBadge";
import { explainPrescription, getExtractedText } from "../../api/documentApi";
import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  formatLanguageOption,
} from "../../utils/languages";

export default function PrescriptionExplanationModal({
  isOpen,
  onClose,
  patientId,
  documentMeta,
  defaultLanguage = DEFAULT_LANGUAGE,
}) {
  const initialLang = defaultLanguage || DEFAULT_LANGUAGE;
  const [selectedLanguage, setSelectedLanguage] = useState(initialLang);

  const [explanationData, setExplanationData] = useState(null);
  const [loadingExplanation, setLoadingExplanation] = useState(false);
  const [explanationError, setExplanationError] = useState("");

  const [originalTextData, setOriginalTextData] = useState(null);
  const [loadingOriginalText, setLoadingOriginalText] = useState(false);
  const [originalTextError, setOriginalTextError] = useState("");

  const isExtracted = documentMeta?.status === "extracted";

  const fetchOriginalText = useCallback(async () => {
    if (!documentMeta?.id || !isExtracted) return;
    setLoadingOriginalText(true);
    setOriginalTextError("");
    try {
      const data = await getExtractedText(documentMeta.id);
      setOriginalTextData(data);
    } catch (err) {
      setOriginalTextError(
        err.friendlyMessage || "Unable to load original prescription text."
      );
    } finally {
      setLoadingOriginalText(false);
    }
  }, [documentMeta?.id, isExtracted]);

  const fetchExplanation = useCallback(
    async (languageToUse) => {
      if (!patientId || !documentMeta?.id || !isExtracted) return;
      setLoadingExplanation(true);
      setExplanationError("");
      try {
        const result = await explainPrescription(
          patientId,
          documentMeta.id,
          languageToUse
        );
        setExplanationData(result);
      } catch (err) {
        setExplanationData(null);
        setExplanationError(
          err.friendlyMessage ||
            "Could not generate a prescription explanation right now."
        );
      } finally {
        setLoadingExplanation(false);
      }
    },
    [patientId, documentMeta?.id, isExtracted]
  );

  useEffect(() => {
    if (!isOpen || !documentMeta) {
      return;
    }

    const startingLang = defaultLanguage || DEFAULT_LANGUAGE;
    setSelectedLanguage(startingLang);
    setExplanationData(null);
    setExplanationError("");
    setOriginalTextData(null);
    setOriginalTextError("");

    if (documentMeta.status === "extracted") {
      fetchOriginalText();
      fetchExplanation(startingLang);
    }
  }, [isOpen, documentMeta, defaultLanguage, fetchOriginalText, fetchExplanation]);

  const handleLanguageChange = (nextLang) => {
    setSelectedLanguage(nextLang);
    if (isExtracted) {
      fetchExplanation(nextLang);
    }
  };

  const sections = explanationData?.sections || {};
  const medicines = Array.isArray(sections.medicines) ? sections.medicines : [];
  const generalInstructions = Array.isArray(sections.general_instructions)
    ? sections.general_instructions
    : [];
  const unclearItems = Array.isArray(sections.unclear_items)
    ? sections.unclear_items
    : [];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={
        documentMeta
          ? `Explain Prescription — ${documentMeta.filename}`
          : "Explain Prescription"
      }
      footer={
        <>
          {isExtracted && (
            <Button
              variant="secondary"
              onClick={() => fetchExplanation(selectedLanguage)}
              disabled={loadingExplanation}
            >
              <RefreshCw size={14} />
              {loadingExplanation ? "Generating..." : "Regenerate Explanation"}
            </Button>
          )}
          <Button variant="primary" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      {!isExtracted && documentMeta && (
        <div className="page-stack">
          <div className="alert alert-warning">
            <Info size={18} className="alert-icon" />
            <div className="alert-content">
              <div className="alert-title">
                Prescription Text Not Extracted Yet
              </div>
              This document currently has status{" "}
              <strong>{documentMeta.status}</strong>. An AI explanation can only
              be generated after the document has been processed and its text
              has been extracted successfully.
              {documentMeta.status === "failed" &&
                " Please contact hospital staff to re-process this document."}
            </div>
          </div>
        </div>
      )}

      {isExtracted && documentMeta && (
        <div className="page-stack">
          <div className="explanation-toolbar">
            <div className="toolbar-group">
              <span className="badge badge-teal">
                <Sparkles size={12} />
                AI-Generated Explanation
              </span>
              {explanationData?.language && (
                <StatusBadge
                  label={`Language: ${explanationData.language}`}
                  tone="info"
                />
              )}
              {explanationData && (
                <StatusBadge
                  label={
                    explanationData.requires_review
                      ? "Staff Review Flagged"
                      : "Generated"
                  }
                  tone={explanationData.requires_review ? "warning" : "success"}
                />
              )}
            </div>

            <div className="explanation-lang-picker">
              <label
                htmlFor="explanation-language-select"
                className="form-label"
                style={{ margin: 0, whiteSpace: "nowrap" }}
              >
                <Globe
                  size={13}
                  style={{ marginRight: 5, verticalAlign: "-2px" }}
                />
                Explain in:
              </label>
              <select
                id="explanation-language-select"
                className="form-select"
                style={{ width: "auto", minWidth: 190 }}
                value={selectedLanguage}
                onChange={(e) => handleLanguageChange(e.target.value)}
                disabled={loadingExplanation}
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {formatLanguageOption(lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="alert alert-info">
            <ShieldAlert size={18} className="alert-icon" />
            <div className="alert-content">
              <strong>Important Safety Notice:</strong>{" "}
              {explanationData?.safety_notice ||
                "This is an AI-generated informational explanation. Refer to the original prescription and consult your doctor or hospital staff if anything is unclear."}
            </div>
          </div>

          {explanationData?.requires_review && (
            <div className="alert alert-warning" role="alert">
              <AlertTriangle size={18} className="alert-icon" />
              <div className="alert-content">
                <div className="alert-title">
                  Clarification Needed — Hospital Staff Review Recommended
                </div>
                Some parts of this prescription were unclear, incomplete, or
                difficult to read from the scan. Do not guess missing dosages or
                instructions; please verify with your doctor or hospital staff.
              </div>
            </div>
          )}

          {explanationData?.ocr_quality_note && (
            <div className="alert alert-warning">
              <Info size={18} className="alert-icon" />
              <div className="alert-content">
                <div className="alert-title">Source Text Quality Note</div>
                {explanationData.ocr_quality_note}
              </div>
            </div>
          )}

          <div className="explanation-split-layout">
            <section
              className="explanation-ai-panel"
              aria-label="AI Prescription Explanation"
            >
              <div className="explanation-panel-header">
                <div className="toolbar-group">
                  <Sparkles size={16} color="#0f766e" />
                  <h4 className="card-title">
                    Simple Explanation ({selectedLanguage})
                  </h4>
                </div>
                <span className="doc-meta-line">
                  AI summary — not a replacement for original prescription
                </span>
              </div>

              {loadingExplanation && (
                <div className="explanation-loading-box">
                  <LoadingSpinner
                    label={`Generating patient-friendly explanation in ${selectedLanguage}...`}
                  />
                </div>
              )}

              {!loadingExplanation && explanationError && (
                <ErrorMessage
                  title="Could not generate explanation"
                  message={explanationError}
                  onRetry={() => fetchExplanation(selectedLanguage)}
                />
              )}

              {!loadingExplanation && !explanationError && explanationData && (
                <div className="page-stack">
                  {sections.summary && (
                    <div className="explanation-section-card">
                      <h5 className="explanation-section-title">Overview</h5>
                      <p className="explanation-summary-text">
                        {sections.summary}
                      </p>
                    </div>
                  )}

                  {medicines.length > 0 && (
                    <div className="explanation-section-card">
                      <h5 className="explanation-section-title">
                        Medicines ({medicines.length})
                      </h5>
                      <div className="med-explanation-list">
                        {medicines.map((med, idx) => (
                          <article
                            key={`${med.name}-${idx}`}
                            className={`med-explanation-item ${
                              med.is_unclear ? "unclear" : ""
                            }`.trim()}
                          >
                            <div className="med-explanation-head">
                              <strong className="med-explanation-name">
                                {med.name}
                              </strong>
                              {med.is_unclear && (
                                <span className="badge badge-warning">
                                  Needs Clarification
                                </span>
                              )}
                            </div>

                            <dl className="med-explanation-dl">
                              {med.purpose && (
                                <div className="med-dl-row">
                                  <dt>What it is for</dt>
                                  <dd>{med.purpose}</dd>
                                </div>
                              )}
                              {(med.dosage || med.frequency) && (
                                <div className="med-dl-row">
                                  <dt>Dosage &amp; Frequency</dt>
                                  <dd>
                                    {[med.dosage, med.frequency]
                                      .filter(Boolean)
                                      .join(" · ")}
                                  </dd>
                                </div>
                              )}
                              {med.duration && (
                                <div className="med-dl-row">
                                  <dt>Duration</dt>
                                  <dd>{med.duration}</dd>
                                </div>
                              )}
                              {med.administration_instructions && (
                                <div className="med-dl-row">
                                  <dt>Instructions</dt>
                                  <dd>{med.administration_instructions}</dd>
                                </div>
                              )}
                              {med.unclear_details && (
                                <div className="med-dl-row med-dl-unclear">
                                  <dt>Unclear Information</dt>
                                  <dd>{med.unclear_details}</dd>
                                </div>
                              )}
                            </dl>
                          </article>
                        ))}
                      </div>
                    </div>
                  )}

                  {generalInstructions.length > 0 && (
                    <div className="explanation-section-card">
                      <h5 className="explanation-section-title">
                        Instructions
                      </h5>
                      <ul className="explanation-bullet-list">
                        {generalInstructions.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {unclearItems.length > 0 && (
                    <div className="explanation-section-card explanation-unclear-card">
                      <h5 className="explanation-section-title">
                        Unclear Information Requiring Clarification
                      </h5>
                      <ul className="explanation-bullet-list">
                        {unclearItems.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {!sections.summary &&
                    medicines.length === 0 &&
                    generalInstructions.length === 0 &&
                    unclearItems.length === 0 &&
                    explanationData.explanation && (
                      <div className="explanation-section-card">
                        <p className="explanation-summary-text">
                          {explanationData.explanation}
                        </p>
                      </div>
                    )}
                </div>
              )}
            </section>

            <aside
              className="explanation-source-panel"
              aria-label="Original Extracted Prescription"
            >
              <div className="explanation-panel-header">
                <div className="toolbar-group">
                  <FileText size={16} color="#475569" />
                  <h4 className="card-title">Original Prescription</h4>
                </div>
                <span className="doc-meta-line">
                  Extracted Source Text (Doc #{documentMeta.id})
                </span>
              </div>

              {loadingOriginalText && (
                <div className="toolbar-group" style={{ padding: "12px 0" }}>
                  <Loader2 size={15} className="spinner" />
                  <span className="text-muted">Loading original text...</span>
                </div>
              )}

              {!loadingOriginalText && originalTextError && (
                <ErrorMessage
                  title="Original text unavailable"
                  message={originalTextError}
                  onRetry={fetchOriginalText}
                />
              )}

              {!loadingOriginalText &&
                !originalTextError &&
                originalTextData && (
                  <div className="page-stack">
                    <div className="doc-details-grid">
                      <div>
                        <span className="doc-detail-label">Method</span>
                        <span className="doc-detail-value">
                          {originalTextData.extraction_method || "—"}
                        </span>
                      </div>
                      <div>
                        <span className="doc-detail-label">Pages</span>
                        <span className="doc-detail-value">
                          {originalTextData.page_count ?? "—"}
                        </span>
                      </div>
                    </div>
                    <pre className="extracted-text-pre explanation-source-pre">
                      {originalTextData.extracted_text ||
                        "No extracted text available."}
                    </pre>
                  </div>
                )}
            </aside>
          </div>
        </div>
      )}
    </Modal>
  );
}
