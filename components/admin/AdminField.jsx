export function AdminField({
  label,
  value,
  onChange,
  multiline = false,
  rows = 4,
  type = "text",
  name,
  autoComplete,
  required = false,
}) {
  const Control = multiline ? "textarea" : "input";

  return (
    <label className="admin-field">
      <span>{label}</span>
      <Control
        type={multiline ? undefined : type}
        name={name}
        autoComplete={autoComplete}
        required={required}
        rows={multiline ? rows : undefined}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export function AdminLinesField({ label, values = [], onChange, rows = 5 }) {
  return (
    <AdminField
      label={label}
      multiline
      rows={rows}
      value={values.join("\n")}
      onChange={(value) => onChange(value.split("\n").map((line) => line.trim()).filter(Boolean))}
    />
  );
}
