export default function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  className = "",
  ...rest
}) {
  const sizeClass = size === "sm" ? "btn-sm" : "";
  const classes = `btn btn-${variant} ${sizeClass} ${className}`.trim();

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}
