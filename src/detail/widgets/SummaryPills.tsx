export function SummaryPills({ rows }: { rows: { label: string; count: number }[] }) {
  return (
    <ul className="sf-summary">
      {rows.map((row) => (
        <li key={row.label}>
          <span>{row.label}</span>
          <span className="sf-num">{row.count}</span>
        </li>
      ))}
    </ul>
  );
}
