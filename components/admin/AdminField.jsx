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
  dir,
  placeholder,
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
        dir={dir}
        lang={dir === "rtl" ? "ar" : undefined}
        placeholder={placeholder}
        rows={multiline ? rows : undefined}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export function AdminLinesField({ label, values = [], onChange, rows = 5, dir, placeholder }) {
  return (
    <AdminField
      label={label}
      multiline
      rows={rows}
      dir={dir}
      placeholder={Array.isArray(placeholder) ? placeholder.join("\n") : placeholder}
      value={(values ?? []).join("\n")}
      onChange={(value) => onChange(value.split("\n").map((line) => line.trim()).filter(Boolean))}
    />
  );
}
