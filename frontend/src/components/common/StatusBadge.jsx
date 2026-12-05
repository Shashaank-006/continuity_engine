export default function StatusBadge({ label, tone = "neutral", icon: Icon }) {
  return (
    <span className={`badge badge-${tone}`}>
      {Icon && <Icon size={12} />}
      <span>{label}</span>
    </span>
  );
}
